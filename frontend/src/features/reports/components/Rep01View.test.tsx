import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { messages } from '../../../shared/i18n/messages';
import type { Rep01Result } from '../api/types';
import { Rep01View } from './Rep01View';
import { groupRep01ByIntensity } from './rep01Data';

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  useRep01: vi.fn(),
  exportToPdf: vi.fn(),
  captureChartAsPng: vi.fn(),
}));

vi.mock('../../../shared/auth/useAuth', () => ({ useAuth: mocks.useAuth }));
vi.mock('../api/useReports', () => ({ useRep01: mocks.useRep01 }));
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
      Aplicar filtros REP-01
    </button>
  ),
}));
vi.mock('./BarChartCanvas', () => ({
  default: ({ data }: { data: unknown }) => (
    <div data-testid="rep01-chart">{JSON.stringify(data)}</div>
  ),
}));

const rows: Rep01Result[] = [
  {
    idRoutine: 1007,
    status: 'APPROVED',
    idTrainerCreator: 3,
    trainerName: 'Ana Lorente',
    creationDate: '2026-12-05',
    totalExercises: 10,
    intensityLevel: 'HIGH',
    cardioRatio: 20,
    strengthRatio: 65,
    flexibilityRatio: 15,
    coveredMuscleGroupIds: [2, 4],
  },
  {
    idRoutine: 1001,
    status: 'APPROVED',
    idTrainerCreator: 2,
    trainerName: 'Marcos García',
    creationDate: '2026-12-01',
    totalExercises: 8,
    intensityLevel: 'MEDIUM',
    cardioRatio: 30,
    strengthRatio: 50,
    flexibilityRatio: 20,
    coveredMuscleGroupIds: [1, 2, 3],
  },
];

function renderView() {
  return render(
    <MemoryRouter>
      <Rep01View />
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

describe('REP-01 view', () => {
  it('shows filters and is not queried before filters are applied', () => {
    mocks.useRep01.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: false,
      isFetching: false,
      fetchStatus: 'idle',
      refetch: vi.fn(),
    });

    renderView();

    expect(screen.getByRole('button', { name: 'Aplicar filtros REP-01' })).toBeInTheDocument();
    expect(mocks.useRep01).toHaveBeenCalledWith({
      programId: null,
      startDate: undefined,
      endDate: undefined,
    });
  });

  it('applies filters and renders table data and grouped chart data', async () => {
    mocks.useRep01.mockReturnValue({
      data: rows,
      isLoading: false,
      isError: false,
      isFetching: false,
      fetchStatus: 'idle',
      refetch: vi.fn(),
    });

    renderView();
    await userEvent.click(screen.getByRole('button', { name: 'Aplicar filtros REP-01' }));

    expect(mocks.useRep01).toHaveBeenLastCalledWith({
      programId: 11,
      startDate: '2026-12-01',
      endDate: '2026-12-31',
    });
    expect(
      screen.getByRole('table', { name: messages.reports.rep01.tableLabel }),
    ).toHaveTextContent('Ana Lorente');
    expect(screen.getByText('2, 4')).toBeInTheDocument();
    expect(await screen.findByTestId('rep01-chart')).toHaveTextContent(
      JSON.stringify([
        { label: 'HIGH', value: 1 },
        { label: 'MEDIUM', value: 1 },
      ]),
    );
  });

  it('shows an empty state when the applied filters return no rows', async () => {
    mocks.useRep01.mockReturnValue({
      data: [],
      isLoading: false,
      isError: false,
      isFetching: false,
      fetchStatus: 'idle',
      refetch: vi.fn(),
    });

    renderView();
    await userEvent.click(screen.getByRole('button', { name: 'Aplicar filtros REP-01' }));

    expect(screen.getByText(messages.reports.detail.emptyTitle)).toBeInTheDocument();
    expect(screen.queryByTestId('rep01-chart')).not.toBeInTheDocument();
  });

  it('shows loading and error states and retries', async () => {
    const refetch = vi.fn();
    mocks.useRep01.mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
      isFetching: true,
      fetchStatus: 'fetching',
      refetch,
    });
    const view = renderView();
    await userEvent.click(screen.getByRole('button', { name: 'Aplicar filtros REP-01' }));
    expect(screen.getByText(messages.states.loading)).toBeInTheDocument();
    view.unmount();

    mocks.useRep01.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      isFetching: false,
      fetchStatus: 'idle',
      refetch,
    });
    renderView();
    await userEvent.click(screen.getByRole('button', { name: 'Aplicar filtros REP-01' }));
    await userEvent.click(screen.getByRole('button', { name: messages.states.retry }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('blocks clients according to the REP-01 registry roles', () => {
    mocks.useAuth.mockReturnValue({
      user: { id: '401', email: 'client@forjafit.demo', role: 'client', capabilities: {} },
    });
    mocks.useRep01.mockReturnValue({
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

  it('keeps DataTable sort changes and derives chart counts only from rows', async () => {
    mocks.useRep01.mockReturnValue({
      data: rows,
      isLoading: false,
      isError: false,
      isFetching: false,
      fetchStatus: 'idle',
      refetch: vi.fn(),
    });
    renderView();
    await userEvent.click(screen.getByRole('button', { name: 'Aplicar filtros REP-01' }));

    await userEvent.click(screen.getByRole('button', { name: /Entrenador creador/ }));

    expect(groupRep01ByIntensity(rows)).toEqual([
      { label: 'HIGH', value: 1 },
      { label: 'MEDIUM', value: 1 },
    ]);
  });

  it('shows the export button when results are ready', async () => {
    mocks.useRep01.mockReturnValue({
      data: rows,
      isLoading: false,
      isError: false,
      isFetching: false,
      fetchStatus: 'idle',
      refetch: vi.fn(),
    });
    renderView();
    await userEvent.click(screen.getByRole('button', { name: 'Aplicar filtros REP-01' }));

    expect(screen.getByRole('button', { name: 'Exportar PDF' })).toBeEnabled();
  });

  it('does not show the export button when there are no rows', async () => {
    mocks.useRep01.mockReturnValue({
      data: [],
      isLoading: false,
      isError: false,
      isFetching: false,
      fetchStatus: 'idle',
      refetch: vi.fn(),
    });
    renderView();
    await userEvent.click(screen.getByRole('button', { name: 'Aplicar filtros REP-01' }));

    expect(screen.queryByRole('button', { name: 'Exportar PDF' })).not.toBeInTheDocument();
  });

  it('exports the visible rows in the active order with formatted cells', async () => {
    mocks.useRep01.mockReturnValue({
      data: rows,
      isLoading: false,
      isError: false,
      isFetching: false,
      fetchStatus: 'idle',
      refetch: vi.fn(),
    });
    renderView();
    await userEvent.click(screen.getByRole('button', { name: 'Aplicar filtros REP-01' }));
    await userEvent.click(screen.getByRole('button', { name: 'Exportar PDF' }));

    const options = mocks.exportToPdf.mock.calls[0]?.[0];
    expect(options).toBeDefined();
    expect(options.title).toBe('Rutinas generadas por programa');
    expect(options.fileName).toBe('rutinas-generadas-por-programa');
    expect(options.table.head).toEqual([
      'Entrenador creador',
      'Fecha de creación',
      'Estado',
      'Número de ejercicios',
      'Intensidad',
      'Proporción de cardio',
      'Proporción de fuerza',
      'Proporción de flexibilidad',
      'IDs de grupos musculares cubiertos',
    ]);
    const body = options.table.body;
    expect(body.map((cells: string[]) => cells[0] ?? '')).toEqual(['Ana Lorente', 'Marcos García']);
    expect(body?.[0]?.[8]).toBe('2, 4');
  });

  it('exports in the active sort order when the user changes the column', async () => {
    mocks.useRep01.mockReturnValue({
      data: rows,
      isLoading: false,
      isError: false,
      isFetching: false,
      fetchStatus: 'idle',
      refetch: vi.fn(),
    });
    renderView();
    await userEvent.click(screen.getByRole('button', { name: 'Aplicar filtros REP-01' }));

    await userEvent.click(screen.getByRole('button', { name: 'Exportar PDF' }));
    expect(
      mocks.exportToPdf.mock.calls[0]?.[0]?.table.body.map((cells: string[]) => cells[0] ?? ''),
    ).toEqual(['Ana Lorente', 'Marcos García']);

    await userEvent.click(screen.getByRole('button', { name: /Entrenador creador/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Exportar PDF' }));
    expect(
      mocks.exportToPdf.mock.calls[1]?.[0]?.table.body.map((cells: string[]) => cells[0] ?? ''),
    ).toEqual(['Marcos García', 'Ana Lorente']);
  });

  it('includes the applied program and date filters in the PDF subtitle', async () => {
    mocks.useRep01.mockReturnValue({
      data: rows,
      isLoading: false,
      isError: false,
      isFetching: false,
      fetchStatus: 'idle',
      refetch: vi.fn(),
    });
    renderView();
    await userEvent.click(screen.getByRole('button', { name: 'Aplicar filtros REP-01' }));
    await userEvent.click(screen.getByRole('button', { name: 'Exportar PDF' }));

    const subtitle = mocks.exportToPdf.mock.calls[0]?.[0]?.subtitle;
    expect(subtitle).toBeDefined();
    expect(subtitle).toContain('Programa: 11');
    expect(subtitle).toContain('Del 1 dic 2026');
    expect(subtitle).toContain('al 31 dic 2026');
  });

  it('lets a trainer (room chief) access and export REP-01', async () => {
    mocks.useAuth.mockReturnValue({
      user: { id: '7', email: 'trainer@forjafit.demo', role: 'trainer', capabilities: {} },
    });
    mocks.useRep01.mockReturnValue({
      data: rows,
      isLoading: false,
      isError: false,
      isFetching: false,
      fetchStatus: 'idle',
      refetch: vi.fn(),
    });
    renderView();
    await userEvent.click(screen.getByRole('button', { name: 'Aplicar filtros REP-01' }));

    expect(screen.getByRole('button', { name: 'Exportar PDF' })).toBeEnabled();
    await userEvent.click(screen.getByRole('button', { name: 'Exportar PDF' }));
    expect(mocks.exportToPdf).toHaveBeenCalledTimes(1);
  });

  it('includes the captured chart image in the PDF export options', async () => {
    mocks.useRep01.mockReturnValue({
      data: rows,
      isLoading: false,
      isError: false,
      isFetching: false,
      fetchStatus: 'idle',
      refetch: vi.fn(),
    });
    renderView();
    await userEvent.click(screen.getByRole('button', { name: 'Aplicar filtros REP-01' }));
    await userEvent.click(screen.getByRole('button', { name: 'Exportar PDF' }));

    const options = mocks.exportToPdf.mock.calls[0]?.[0];
    expect(options).toBeDefined();
    expect(options.chartImage).toBe('data:image/png;base64,abc');
    expect(mocks.captureChartAsPng).toHaveBeenCalledTimes(1);
  });

  it('offers table-only export when chart capture fails', async () => {
    mocks.useRep01.mockReturnValue({
      data: rows,
      isLoading: false,
      isError: false,
      isFetching: false,
      fetchStatus: 'idle',
      refetch: vi.fn(),
    });
    mocks.captureChartAsPng.mockRejectedValue(new Error('chart-capture: boom'));
    renderView();
    await userEvent.click(screen.getByRole('button', { name: 'Aplicar filtros REP-01' }));
    await userEvent.click(screen.getByRole('button', { name: 'Exportar PDF' }));

    // Error panel is shown with retry and table-only options.
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudo capturar el gráfico para el PDF.',
    );
    expect(screen.getByRole('button', { name: 'Reintentar captura' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Exportar solo la tabla' })).toBeInTheDocument();

    // Exporting table-only does not include the chart image.
    await userEvent.click(screen.getByRole('button', { name: 'Exportar solo la tabla' }));
    const options = mocks.exportToPdf.mock.calls[0]?.[0];
    expect(options).toBeDefined();
    expect(options.chartImage).toBeUndefined();
  });
});
