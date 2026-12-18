import { describe, expect, it, vi } from 'vitest';
import { captureChartAsPng } from './captureChart';

vi.mock('html2canvas-pro', () => ({
  default: vi.fn().mockResolvedValue(document.createElement('canvas')),
}));

function rect(width: number, height: number): DOMRect {
  return {
    width,
    height,
    top: 0,
    left: 0,
    bottom: height,
    right: width,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  } as unknown as DOMRect;
}

describe('captureChartAsPng', () => {
  it('captures a canvas element directly with toDataURL', async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 100;
    canvas.height = 50;
    vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue(rect(100, 50));
    const spy = vi.spyOn(canvas, 'toDataURL').mockReturnValue('data:image/png;base64,canvas');

    const result = await captureChartAsPng(canvas);

    expect(result).toBe('data:image/png;base64,canvas');
    expect(spy).toHaveBeenCalledWith('image/png');
  });

  it('throws when the element is null', async () => {
    await expect(captureChartAsPng(null)).rejects.toThrow('elemento del gráfico no encontrado');
  });

  it('throws when the element is not visible', async () => {
    const div = document.createElement('div');
    div.style.display = 'none';
    vi.spyOn(div, 'getBoundingClientRect').mockReturnValue(rect(100, 50));
    document.body.appendChild(div);
    try {
      await expect(captureChartAsPng(div)).rejects.toThrow('no es visible');
    } finally {
      document.body.removeChild(div);
    }
  });

  it('throws when the element has no dimensions', async () => {
    const div = document.createElement('div');
    vi.spyOn(div, 'getBoundingClientRect').mockReturnValue(rect(0, 0));
    await expect(captureChartAsPng(div)).rejects.toThrow('no tiene dimensiones válidas');
  });

  it('uses html2canvas for non-canvas elements', async () => {
    const html2canvas = (await import('html2canvas-pro')).default as unknown as ReturnType<
      typeof vi.fn
    >;
    const mockCanvas = document.createElement('canvas');
    vi.spyOn(mockCanvas, 'toDataURL').mockReturnValue('data:image/png;base64,mocked');
    html2canvas.mockResolvedValue(mockCanvas);

    const div = document.createElement('div');
    vi.spyOn(div, 'getBoundingClientRect').mockReturnValue(rect(100, 50));

    const result = await captureChartAsPng(div, 1);

    expect(result).toBe('data:image/png;base64,mocked');
    expect(html2canvas).toHaveBeenCalledWith(div, {
      scale: 1,
      useCORS: true,
      logging: false,
      backgroundColor: null,
    });
  });

  it('reports a rasterization failure as a chart-capture error', async () => {
    const html2canvas = (await import('html2canvas-pro')).default as unknown as ReturnType<
      typeof vi.fn
    >;
    html2canvas.mockRejectedValue(new Error('Attempting to parse an unsupported color function'));

    const div = document.createElement('div');
    vi.spyOn(div, 'getBoundingClientRect').mockReturnValue(rect(100, 50));

    await expect(captureChartAsPng(div)).rejects.toThrow(/^chart-capture: .*unsupported color/);
  });
});
