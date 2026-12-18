/**
 * Captura un gráfico visible del DOM y devuelve una imagen PNG como data URL.
 *
 * @remarks
 * Soporta tres tipos de gráfico usados por los informes:
 * - Canvas HTML5 (REP-01, REP-02, REP-03): se captura con `toDataURL()` para
 *   preservar la resolución intrínseca del canvas.
 * - SVG (REP-04, REP-05): se rasteriza con `html2canvas` para conservar los
 *   estilos, dimensiones, fuentes y `viewBox` tal como se ven en pantalla.
 * - HTML/CSS (REP-06a, REP-06c): se captura con `html2canvas` sobre el
 *   contenedor del gráfico.
 *
 * Se usa `html2canvas-pro` (fork de `html2canvas`) porque entiende las
 * funciones de color modernas (`color()`, `color-mix()`, `oklch()`) que usan
 * las insignias y tarjetas; `html2canvas` fallaba al encontrarlas. Se importa
 * de forma diferida para no encarecer el bundle inicial de la aplicación.
 *
 * @param element - Contenedor del gráfico a capturar.
 * @param scale - Factor de escala para la captura (afecta la resolución).
 * @returns Data URL PNG de la imagen capturada.
 * @throws {Error} Cuando el elemento no existe, no es visible, no tiene
 *   dimensiones o no se puede rasterizar. El mensaje empieza siempre por
 *   `chart-capture`, para que la exportación ofrezca exportar solo la tabla.
 */
export async function captureChartAsPng(
  element: HTMLElement | null,
  scale: number = 2,
): Promise<string> {
  if (element === null) {
    throw new Error('chart-capture: elemento del gráfico no encontrado');
  }

  const style = getComputedStyle(element);
  if (style.display === 'none') {
    throw new Error('chart-capture: el gráfico no es visible');
  }

  const rect = element.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) {
    throw new Error('chart-capture: el gráfico no tiene dimensiones válidas');
  }

  // Captura directa de un canvas HTML5: preserva su resolución intrínseca.
  if (element.tagName === 'CANVAS') {
    const canvas = element as HTMLCanvasElement;
    const dataUrl = canvas.toDataURL('image/png');
    if (!dataUrl || dataUrl === 'data:,') {
      throw new Error('chart-capture: no se pudo generar la imagen del canvas');
    }
    return dataUrl;
  }

  // SVG y HTML/CSS: rasterizar con html2canvas para conservar la apariencia visual.
  const { default: html2canvas } = await import('html2canvas-pro');
  let canvas: HTMLCanvasElement;
  try {
    canvas = await html2canvas(element, {
      scale,
      useCORS: true,
      logging: false,
      backgroundColor: null,
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`chart-capture: no se pudo rasterizar el gráfico (${reason})`, {
      cause: error,
    });
  }

  const dataUrl = canvas.toDataURL('image/png');
  if (!dataUrl || dataUrl === 'data:,') {
    throw new Error('chart-capture: no se pudo generar la imagen del gráfico');
  }
  return dataUrl;
}
