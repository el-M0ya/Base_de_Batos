import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { messages } from '../../../shared/i18n/messages';
import type { Rep02Result } from '../api/types';
import { Rep02View } from './Rep02View';
import { rep02ChartData } from './rep02Data';

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  useRep02: vi.fn(),
  exportToPdf: vi.fn(),
  captureChartAsPng: vi.fn(),
}));

vi.mock('../../../shared/auth/useAuth', () => ({ useAuth: mocks.useAuth }));
vi.mock('../api/useReports', () => ({ useRep02: mocks.useRep02 }));
vi.mock('../../../shared/export/exportToPdf', () => ({ exportToPdf: mocks.exportToPdf }));
vi.mock('../../../shared/export/captureChart', () => ({
  captureChartAsPng: mocks.captureChartAsPng,
}));
vi.mock('./ReportFilters', () => ({
  ProgramReportFilters: ({
    onApply,
  }: {
    onApply: (filters: {
      programId: number;
      startDate: string | undefined;
      endDate: string | undefined;
    }) => void;
  }) => (
    <button
      type="button"
      onClick={() =>
        onApply({
          programId: 11,
          startDate: '2026-12-01',
          endDate: '2026-12-31',
        })
      }
    >
      Aplicar filtros REP-02
    </button>
  ),
}));
vi.mock('./BarChartCanvas', () => ({
  default: ({ data }: { data: unknown }) => (
    <div data-testid="rep02-chart">{JSON.stringify(data)}</div>
  ),
}));

const rows: Rep02Result[] = [
  {
    idExercise: 31,
    exerciseName: 'Sentadilla',
    routineIntensity: 'HIGH',
    idMuscleGroup: 2,
    muscleGroupName: 'Piernas',
    usageCount: 4,
  },
  {
    idExercise: 31,
    exerciseName: 'Sentadilla',
    routineIntensity: 'MEDIUM',
    idMuscleGroup: 1,
    muscleGroupName: 'Pecho',
    usageCount: 3,
  },
];

function renderView() {
  return render(
    <MemoryRouter>
      <Rep02View />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.exportToPdf.mockReset();
  mocks.exportToPdf.mockResolvedValue(undefined);
  mocks.captureChartAsPng.mockReset();
  mocks.captureChartAsPng.mockResolvedValue('data:image/png;base64,abc');
  mocks.useAuth.mockReturnValue({
    user: { id: '7', email: 'admin@forjafit.demo', role: 'administrator', capabilities: {} },
  });
});

describe('REP-02 view', () => {
  it('shows filters and does not query before filters are applied', () => {
    mocks.useRep02.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: false,
      isFetching: false,
      fetchStatus: 'idle',
      refetch: vi.fn(),
    });
    renderView();

    expect(screen.getByRole('button', { name: 'Aplicar filtros REP-02' })).toBeInTheDocument();
    expect(mocks.useRep02).toHaveBeenCalledWith({
      programId: null,
      startDate: undefined,
      endDate: undefined,
    });
  });

  it('applies filters and renders every exercise combination and chart values', async () => {
    mocks.useRep02.mockReturnValue({
      data: rows,
      isLoading: false,
      isError: false,
      isFetching: false,
      fetchStatus: 'idle',
      refetch: vi.fn(),
    });
    renderView();

    await userEvent.click(screen.getByRole('button', { name: 'Aplicar filtros REP-02' }));

    expect(mocks.useRep02).toHaveBeenLastCalledWith({
      programId: 11,
      startDate: '2026-12-01',
      endDate: '2026-12-31',
    });
    const table = screen.getByRole('table', { name: messages.reports.rep02.tableLabel });
    expect(table).toHaveTextContent('HIGH');
    expect(table).toHaveTextContent('Piernas');
    expect(table).toHaveTextContent('MEDIUM');
    expect(table).toHaveTextContent('Pecho');
    expect(table).toHaveTextContent('4');
    expect(table).toHaveTextContent('3');
    expect(await screen.findByTestId('rep02-chart')).toHaveTextContent(
      JSON.stringify(rep02ChartData(rows)),
    );
  });

  it('preserves multiple rows for the same exercise', () => {
    expect(rep02ChartData(rows)).toEqual([
      { label: 'Sentadilla — HIGH — Piernas', value: 4 },
      { label: 'Sentadilla — MEDIUM — Pecho', value: 3 },
    ]);
  });

  it('shows an empty state and hides the chart', async () => {
    mocks.useRep02.mockReturnValue({
      data: [],
      isLoading: false,
      isError: false,
      isFetching: false,
      fetchStatus: 'idle',
      refetch: vi.fn(),
    });
    renderView();
    await userEvent.click(screen.getByRole('button', { name: 'Aplicar filtros REP-02' }));

    expect(screen.getByText(messages.reports.detail.emptyTitle)).toBeInTheDocument();
    expect(screen.queryByTestId('rep02-chart')).not.toBeInTheDocument();
  });

  it('shows loading and error states and retries', async () => {
    const refetch = vi.fn();
    mocks.useRep02.mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
      isFetching: true,
      fetchStatus: 'fetching',
      refetch,
    });
    const view = renderView();
    await userEvent.click(screen.getByRole('button', { name: 'Aplicar filtros REP-02' }));
    expect(screen.getByText(messages.states.loading)).toBeInTheDocument();
    view.unmount();

    mocks.useRep02.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      isFetching: false,
      fetchStatus: 'idle',
      refetch,
    });
    renderView();
    await userEvent.click(screen.getByRole('button', { name: 'Aplicar filtros REP-02' }));
    await userEvent.click(screen.getByRole('button', { name: messages.states.retry }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('supports DataTable sorting callbacks', async () => {
    mocks.useRep02.mockReturnValue({
      data: rows,
      isLoading: false,
      isError: false,
      isFetching: false,
      fetchStatus: 'idle',
      refetch: vi.fn(),
    });
    renderView();
    await userEvent.click(screen.getByRole('button', { name: 'Aplicar filtros REP-02' }));
    await userEvent.click(screen.getByRole('button', { name: /Ejercicio/ }));
    expect(
      screen.getByRole('table', { name: messages.reports.rep02.tableLabel }),
    ).toBeInTheDocument();
  });

  it('blocks clients according to the REP-02 registry roles', () => {
    mocks.useAuth.mockReturnValue({
      user: { id: '401', email: 'client@forjafit.demo', role: 'client', capabilities: {} },
    });
    mocks.useRep02.mockReturnValue({
      data: [],
      isLoading: false,
      isError: false,
      isFetching: false,
      fetchStatus: 'idle',
      refetch: vi.fn(),
    });
    renderView();
    expect(screen.getByRole('alert')).toHaveTextContent(messages.auth.notAuthorized);
  });

  it('shows the export button when results are ready', async () => {
    mocks.useRep02.mockReturnValue({
      data: rows,
      isLoading: false,
      isError: false,
      isFetching: false,
      fetchStatus: 'idle',
      refetch: vi.fn(),
    });
    renderView();
    await userEvent.click(screen.getByRole('button', { name: 'Aplicar filtros REP-02' }));

    expect(screen.getByRole('button', { name: 'Exportar PDF' })).toBeEnabled();
  });

  it('does not show the export button when there are no rows', async () => {
    mocks.useRep02.mockReturnValue({
      data: [],
      isLoading: false,
      isError: false,
      isFetching: false,
      fetchStatus: 'idle',
      refetch: vi.fn(),
    });
    renderView();
    await userEvent.click(screen.getByRole('button', { name: 'Aplicar filtros REP-02' }));

    expect(screen.queryByRole('button', { name: 'Exportar PDF' })).not.toBeInTheDocument();
  });

  it('exports the visible rows in the active order', async () => {
    mocks.useRep02.mockReturnValue({
      data: rows,
      isLoading: false,
      isError: false,
      isFetching: false,
      fetchStatus: 'idle',
      refetch: vi.fn(),
    });
    renderView();
    await userEvent.click(screen.getByRole('button', { name: 'Aplicar filtros REP-02' }));
    await userEvent.click(screen.getByRole('button', { name: 'Exportar PDF' }));

    const options = mocks.exportToPdf.mock.calls[0]?.[0];
    expect(options.title).toBe('Ejercicios más utilizados');
    expect(options.fileName).toBe('ejercicios-utilizados-por-programa');
    expect(options.table.head).toEqual([
      'Ejercicio',
      'Intensidad objetivo',
      'Grupo muscular',
      'Número de usos',
    ]);
    const body = options.table.body;
    expect(body.map((cells: string[]) => cells[0] ?? '')).toEqual(['Sentadilla', 'Sentadilla']);
    expect(body.map((cells: string[]) => cells[3] ?? '')).toEqual(['4', '3']);
  });

  it('exports in the active sort order when the user changes the column', async () => {
    mocks.useRep02.mockReturnValue({
      data: rows,
      isLoading: false,
      isError: false,
      isFetching: false,
      fetchStatus: 'idle',
      refetch: vi.fn(),
    });
    renderView();
    await userEvent.click(screen.getByRole('button', { name: 'Aplicar filtros REP-02' }));

    await userEvent.click(screen.getByRole('button', { name: 'Exportar PDF' }));
    expect(
      mocks.exportToPdf.mock.calls[0]?.[0]?.table.body.map((cells: string[]) => cells[3] ?? ''),
    ).toEqual(['4', '3']);

    await userEvent.click(screen.getByRole('button', { name: /Número de usos/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Exportar PDF' }));
    expect(
      mocks.exportToPdf.mock.calls[1]?.[0]?.table.body.map((cells: string[]) => cells[3] ?? ''),
    ).toEqual(['3', '4']);
  });

  it('includes the applied program and date filters in the PDF subtitle', async () => {
    mocks.useRep02.mockReturnValue({
      data: rows,
      isLoading: false,
      isError: false,
      isFetching: false,
      fetchStatus: 'idle',
      refetch: vi.fn(),
    });
    renderView();
    await userEvent.click(screen.getByRole('button', { name: 'Aplicar filtros REP-02' }));
    await userEvent.click(screen.getByRole('button', { name: 'Exportar PDF' }));

    const subtitle = mocks.exportToPdf.mock.calls[0]?.[0]?.subtitle;
    expect(subtitle).toBeDefined();
    expect(subtitle).toContain('Programa: 11');
    expect(subtitle).toContain('Del 1 dic 2026');
    expect(subtitle).toContain('al 31 dic 2026');
  });

  it('lets a trainer (room chief) access and export REP-02', async () => {
    mocks.useAuth.mockReturnValue({
      user: { id: '7', email: 'trainer@forjafit.demo', role: 'trainer', capabilities: {} },
    });
    mocks.useRep02.mockReturnValue({
      data: rows,
      isLoading: false,
      isError: false,
      isFetching: false,
      fetchStatus: 'idle',
      refetch: vi.fn(),
    });
    renderView();
    await userEvent.click(screen.getByRole('button', { name: 'Aplicar filtros REP-02' }));

    expect(screen.getByRole('button', { name: 'Exportar PDF' })).toBeEnabled();
    await userEvent.click(screen.getByRole('button', { name: 'Exportar PDF' }));
    expect(mocks.exportToPdf).toHaveBeenCalledTimes(1);
  });

  it('includes the captured chart image in the PDF export options', async () => {
    mocks.useRep02.mockReturnValue({
      data: rows,
      isLoading: false,
      isError: false,
      isFetching: false,
      fetchStatus: 'idle',
      refetch: vi.fn(),
    });
    renderView();
    await userEvent.click(screen.getByRole('button', { name: 'Aplicar filtros REP-02' }));
    await userEvent.click(screen.getByRole('button', { name: 'Exportar PDF' }));

    const options = mocks.exportToPdf.mock.calls[0]?.[0];
    expect(options).toBeDefined();
    expect(options.chartImage).toBe('data:image/png;base64,abc');
    expect(mocks.captureChartAsPng).toHaveBeenCalledTimes(1);
  });

  it('offers table-only export when chart capture fails', async () => {
    mocks.useRep02.mockReturnValue({
      data: rows,
      isLoading: false,
      isError: false,
      isFetching: false,
      fetchStatus: 'idle',
      refetch: vi.fn(),
    });
    mocks.captureChartAsPng.mockRejectedValue(new Error('chart-capture: boom'));
    renderView();
    await userEvent.click(screen.getByRole('button', { name: 'Aplicar filtros REP-02' }));
    await userEvent.click(screen.getByRole('button', { name: 'Exportar PDF' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudo capturar el gráfico para el PDF.',
    );
    expect(screen.getByRole('button', { name: 'Reintentar captura' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Exportar solo la tabla' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Exportar solo la tabla' }));
    const options = mocks.exportToPdf.mock.calls[0]?.[0];
    expect(options).toBeDefined();
    expect(options.chartImage).toBeUndefined();
  });
});
