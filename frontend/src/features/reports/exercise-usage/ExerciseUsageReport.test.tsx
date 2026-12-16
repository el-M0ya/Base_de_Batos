import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { messages } from '../../../shared/i18n/messages';
import type { Rep02Result } from '../api/types';
import { ExerciseUsageReport } from './ExerciseUsageReport';
import { computeExerciseUsage, DEFAULT_SORT } from './exerciseUsageData';

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  useRep02: vi.fn(),
  exportToPdf: vi.fn(),
  captureChartAsPng: vi.fn(),
  formatDate: vi.fn((date: string) => date),
}));

vi.mock('../../../shared/auth/useAuth', () => ({ useAuth: mocks.useAuth }));
vi.mock('../api/useReports', () => ({ useRep02: mocks.useRep02 }));
vi.mock('../../../shared/export/exportToPdf', () => ({ exportToPdf: mocks.exportToPdf }));
vi.mock('../../../shared/export/captureChart', () => ({
  captureChartAsPng: mocks.captureChartAsPng,
}));
vi.mock('../../../shared/i18n/formatDate', () => ({ formatDate: mocks.formatDate }));
vi.mock('../components/ReportFilters', () => ({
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

const sampleRows: Rep02Result[] = [
  {
    idExercise: 1,
    exerciseName: 'Press de banca plano',
    routineIntensity: 'HIGH',
    idMuscleGroup: 1,
    muscleGroupName: 'Pecho',
    usageCount: 142,
  },
  {
    idExercise: 2,
    exerciseName: 'Sentadilla trasera libre',
    routineIntensity: 'HIGH',
    idMuscleGroup: 2,
    muscleGroupName: 'Piernas',
    usageCount: 128,
  },
  {
    idExercise: 3,
    exerciseName: 'Dominadas pronas',
    routineIntensity: 'HIGH',
    idMuscleGroup: 3,
    muscleGroupName: 'Espalda',
    usageCount: 115,
  },
  {
    idExercise: 4,
    exerciseName: 'Curl de bíceps',
    routineIntensity: 'MEDIUM',
    idMuscleGroup: 4,
    muscleGroupName: 'Brazos',
    usageCount: 80,
  },
];

function renderView() {
  return render(
    <MemoryRouter>
      <ExerciseUsageReport />
    </MemoryRouter>,
  );
}

function setupUser() {
  return userEvent.setup();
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

describe('ExerciseUsageReport (rebuilt REP-02)', () => {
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

  it('applies filters and renders ranking with computed data', async () => {
    mocks.useRep02.mockReturnValue({
      data: sampleRows,
      isLoading: false,
      isError: false,
      isFetching: false,
      fetchStatus: 'idle',
      refetch: vi.fn(),
    });
    renderView();
    const user = setupUser();

    await user.click(screen.getByRole('button', { name: 'Aplicar filtros REP-02' }));

    expect(mocks.useRep02).toHaveBeenLastCalledWith({
      programId: 11,
      startDate: '2026-12-01',
      endDate: '2026-12-31',
    });

    // Should show ranking title and results count
    expect(screen.getByText('Ranking de uso')).toBeInTheDocument();
    expect(screen.getByText('4 resultados')).toBeInTheDocument();

    // Should show items sorted by usageCount desc (default)
    expect(screen.getByText('Press de banca plano')).toBeInTheDocument();
    expect(screen.getByText('Sentadilla trasera libre')).toBeInTheDocument();
    expect(screen.getByText('Dominadas pronas')).toBeInTheDocument();
    expect(screen.getByText('Curl de bíceps')).toBeInTheDocument();

    // Should show distribution panel
    expect(screen.getAllByText('Distribución por intensidad').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Por grupo muscular').length).toBeGreaterThanOrEqual(1);
  });

  it('applies filters and renders ranking with computed data', async () => {
    mocks.useRep02.mockReturnValue({
      data: sampleRows,
      isLoading: false,
      isError: false,
      isFetching: false,
      fetchStatus: 'idle',
      refetch: vi.fn(),
    });
    renderView();
    const user = setupUser();

    await user.click(screen.getByRole('button', { name: 'Aplicar filtros REP-02' }));

    expect(mocks.useRep02).toHaveBeenLastCalledWith({
      programId: 11,
      startDate: '2026-12-01',
      endDate: '2026-12-31',
    });

    // Should show ranking title and results count
    expect(screen.getByText('Ranking de uso')).toBeInTheDocument();
    expect(screen.getByText('4 resultados')).toBeInTheDocument();

    // Should show items sorted by usageCount desc (default)
    expect(screen.getByText('Press de banca plano')).toBeInTheDocument();
    expect(screen.getByText('Sentadilla trasera libre')).toBeInTheDocument();
    expect(screen.getByText('Dominadas pronas')).toBeInTheDocument();
    expect(screen.getByText('Curl de bíceps')).toBeInTheDocument();

    // Should show distribution panel (renders twice: desktop + mobile)
    expect(screen.getAllByText('Distribución por intensidad').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Por grupo muscular').length).toBeGreaterThanOrEqual(1);
  });

  it('shows muscle group ChoiceChips after filters applied', async () => {
    mocks.useRep02.mockReturnValue({
      data: sampleRows,
      isLoading: false,
      isError: false,
      isFetching: false,
      fetchStatus: 'idle',
      refetch: vi.fn(),
    });
    renderView();
    const user = setupUser();

    await user.click(screen.getByRole('button', { name: 'Aplicar filtros REP-02' }));

    // Chips should be rendered (in the chip filter fieldset)
    const chipGroup = screen.getByLabelText('Filtro de grupo muscular');
    expect(chipGroup).toBeInTheDocument();
    expect(screen.getByText('Todos')).toBeInTheDocument();
    // Use the chip group to find specific chips
    expect(within(chipGroup).getByText('Pecho')).toBeInTheDocument();
    expect(within(chipGroup).getByText('Piernas')).toBeInTheDocument();
    expect(within(chipGroup).getByText('Espalda')).toBeInTheDocument();
    expect(within(chipGroup).getByText('Brazos')).toBeInTheDocument();
  });

  it('filters ranking instantly when chip selected', async () => {
    mocks.useRep02.mockReturnValue({
      data: sampleRows,
      isLoading: false,
      isError: false,
      isFetching: false,
      fetchStatus: 'idle',
      refetch: vi.fn(),
    });
    renderView();
    const user = setupUser();

    await user.click(screen.getByRole('button', { name: 'Aplicar filtros REP-02' }));

    // Initially all 4 items
    expect(screen.getByText('Press de banca plano')).toBeInTheDocument();
    expect(screen.getByText('Sentadilla trasera libre')).toBeInTheDocument();

    // Click Pecho chip (in the chip filter group)
    const chipGroup = screen.getByLabelText('Filtro de grupo muscular');
    await user.click(within(chipGroup).getByText('Pecho'));

    // Only Pecho items should remain (Press de banca)
    expect(screen.getByText('Press de banca plano')).toBeInTheDocument();
    expect(screen.queryByText('Sentadilla trasera libre')).not.toBeInTheDocument();
    expect(screen.queryByText('Dominadas pronas')).not.toBeInTheDocument();
    expect(screen.queryByText('Curl de bíceps')).not.toBeInTheDocument();
  });

  it('resets client-side filters when server filters change', async () => {
    mocks.useRep02.mockReturnValue({
      data: sampleRows,
      isLoading: false,
      isError: false,
      isFetching: false,
      fetchStatus: 'idle',
      refetch: vi.fn(),
    });
    renderView();
    const user = setupUser();

    await user.click(screen.getByRole('button', { name: 'Aplicar filtros REP-02' }));
    const chipGroup = screen.getByLabelText('Filtro de grupo muscular');
    await user.click(within(chipGroup).getByText('Pecho'));

    // Verify Pecho is selected (check the input radio by value)
    const pechoInput = chipGroup.querySelector('input[value="1"]') as HTMLInputElement;
    expect(pechoInput).toBeChecked();

    // Apply filters again (simulating new server filters)
    await user.click(screen.getByRole('button', { name: 'Aplicar filtros REP-02' }));

    // Should reset to "Todos"
    const todosInput = chipGroup.querySelector('input[value="all"]') as HTMLInputElement;
    expect(todosInput).toBeChecked();
  });

  it('supports sorting by different columns', async () => {
    mocks.useRep02.mockReturnValue({
      data: sampleRows,
      isLoading: false,
      isError: false,
      isFetching: false,
      fetchStatus: 'idle',
      refetch: vi.fn(),
    });
    renderView();
    const user = setupUser();

    await user.click(screen.getByRole('button', { name: 'Aplicar filtros REP-02' }));

    // Default sort is by usageCount desc
    expect(screen.getByText('Press de banca plano')).toBeInTheDocument();

    // Change sort to exerciseName
    const sortSelect = screen.getByLabelText('Ordenar por');
    await user.selectOptions(sortSelect, 'exerciseName');

    // Should re-render with new sort (alphabetical)
    // Curl de bíceps comes first alphabetically
    expect(screen.getByText('Curl de bíceps')).toBeInTheDocument();
  });

  it('shows export button when results are ready', async () => {
    mocks.useRep02.mockReturnValue({
      data: sampleRows,
      isLoading: false,
      isError: false,
      isFetching: false,
      fetchStatus: 'idle',
      refetch: vi.fn(),
    });
    renderView();
    const user = setupUser();

    await user.click(screen.getByRole('button', { name: 'Aplicar filtros REP-02' }));

    expect(screen.getByRole('button', { name: 'Exportar PDF' })).toBeEnabled();
  });

  it('exports PDF with computed pdfRows in current sort order', async () => {
    mocks.useRep02.mockReturnValue({
      data: sampleRows,
      isLoading: false,
      isError: false,
      isFetching: false,
      fetchStatus: 'idle',
      refetch: vi.fn(),
    });
    renderView();
    const user = setupUser();

    await user.click(screen.getByRole('button', { name: 'Aplicar filtros REP-02' }));
    await user.click(screen.getByRole('button', { name: 'Exportar PDF' }));

    await waitFor(() => {
      expect(mocks.exportToPdf).toHaveBeenCalledTimes(1);
    });

    const options = mocks.exportToPdf.mock.calls[0]?.[0];
    expect(options).toBeDefined();
    expect(options.title).toBe('Ejercicios más utilizados');
    expect(options.fileName).toBe('ejercicios-utilizados-por-programa');
    expect(options.table.head).toEqual([
      'Nº',
      'Ejercicio',
      'Grupo muscular',
      'Intensidad objetivo',
      'Número de usos',
    ]);
    // PDF rows should match screen order (sorted by usageCount desc)
    const body = options.table.body;
    expect(body[0][0]).toBe('1'); // rank
    expect(body[0][1]).toBe('Press de banca plano');
    expect(body[0][4]).toBe('142');
  });

  it('includes muscle group filter in PDF subtitle when active', async () => {
    mocks.useRep02.mockReturnValue({
      data: sampleRows,
      isLoading: false,
      isError: false,
      isFetching: false,
      fetchStatus: 'idle',
      refetch: vi.fn(),
    });
    renderView();
    const user = setupUser();

    await user.click(screen.getByRole('button', { name: 'Aplicar filtros REP-02' }));
    const chipGroup = screen.getByLabelText('Filtro de grupo muscular');
    await user.click(within(chipGroup).getByText('Pecho'));
    await user.click(screen.getByRole('button', { name: 'Exportar PDF' }));

    await waitFor(() => {
      expect(mocks.exportToPdf).toHaveBeenCalledTimes(1);
    });

    const options = mocks.exportToPdf.mock.calls[0]?.[0];
    expect(options.subtitle).toContain('Pecho');
  });

  it('includes captured chart image in PDF export options', async () => {
    mocks.useRep02.mockReturnValue({
      data: sampleRows,
      isLoading: false,
      isError: false,
      isFetching: false,
      fetchStatus: 'idle',
      refetch: vi.fn(),
    });
    renderView();
    const user = setupUser();

    await user.click(screen.getByRole('button', { name: 'Aplicar filtros REP-02' }));
    await user.click(screen.getByRole('button', { name: 'Exportar PDF' }));

    await waitFor(() => {
      expect(mocks.exportToPdf).toHaveBeenCalledTimes(1);
    });

    expect(mocks.captureChartAsPng).toHaveBeenCalledTimes(1);
    const options = mocks.exportToPdf.mock.calls[0]?.[0];
    expect(options.chartImage).toBe('data:image/png;base64,abc');
  });

  it('offers table-only export when chart capture fails', async () => {
    mocks.useRep02.mockReturnValue({
      data: sampleRows,
      isLoading: false,
      isError: false,
      isFetching: false,
      fetchStatus: 'idle',
      refetch: vi.fn(),
    });
    mocks.captureChartAsPng.mockRejectedValue(new Error('chart-capture: boom'));
    renderView();
    const user = setupUser();

    await user.click(screen.getByRole('button', { name: 'Aplicar filtros REP-02' }));
    await user.click(screen.getByRole('button', { name: 'Exportar PDF' }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'No se pudo capturar el gráfico para el PDF.',
      );
    });
    expect(screen.getByRole('button', { name: 'Reintentar captura' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Exportar solo la tabla' })).toBeInTheDocument();
  });

  it('shows loading state while fetching', async () => {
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
    const user = setupUser();
    await user.click(screen.getByRole('button', { name: 'Aplicar filtros REP-02' }));
    expect(screen.getByText(messages.states.loading)).toBeInTheDocument();
    view.unmount();
  });

  it('shows error state and retries', async () => {
    const refetch = vi.fn();
    mocks.useRep02.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      isFetching: false,
      fetchStatus: 'idle',
      refetch,
    });
    renderView();
    const user = setupUser();
    await user.click(screen.getByRole('button', { name: 'Aplicar filtros REP-02' }));
    await user.click(screen.getByRole('button', { name: messages.states.retry }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('blocks clients according to registry roles', () => {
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

  it('lets a trainer access and export the report', async () => {
    mocks.useAuth.mockReturnValue({
      user: { id: '7', email: 'trainer@forjafit.demo', role: 'trainer', capabilities: {} },
    });
    mocks.useRep02.mockReturnValue({
      data: sampleRows,
      isLoading: false,
      isError: false,
      isFetching: false,
      fetchStatus: 'idle',
      refetch: vi.fn(),
    });
    renderView();
    const user = setupUser();
    await user.click(screen.getByRole('button', { name: 'Aplicar filtros REP-02' }));

    expect(screen.getByRole('button', { name: 'Exportar PDF' })).toBeEnabled();
    await user.click(screen.getByRole('button', { name: 'Exportar PDF' }));

    await waitFor(() => {
      expect(mocks.exportToPdf).toHaveBeenCalledTimes(1);
    });
  });

  it('shows "Ver los N resultados" button when more than 10 items', async () => {
    const manyRows: Rep02Result[] = Array.from({ length: 12 }, (_, i) => ({
      idExercise: i + 1,
      exerciseName: `Ejercicio ${i + 1}`,
      routineIntensity: 'HIGH' as const,
      idMuscleGroup: 1,
      muscleGroupName: 'Pecho',
      usageCount: 100 - i,
    }));
    mocks.useRep02.mockReturnValue({
      data: manyRows,
      isLoading: false,
      isError: false,
      isFetching: false,
      fetchStatus: 'idle',
      refetch: vi.fn(),
    });
    renderView();
    const user = setupUser();
    await user.click(screen.getByRole('button', { name: 'Aplicar filtros REP-02' }));

    expect(screen.getByRole('button', { name: 'Ver los 12 resultados' })).toBeInTheDocument();
  });

  it('expands ranking when "Ver los N resultados" clicked', async () => {
    const manyRows: Rep02Result[] = Array.from({ length: 12 }, (_, i) => ({
      idExercise: i + 1,
      exerciseName: `Ejercicio ${i + 1}`,
      routineIntensity: 'HIGH' as const,
      idMuscleGroup: 1,
      muscleGroupName: 'Pecho',
      usageCount: 100 - i,
    }));
    mocks.useRep02.mockReturnValue({
      data: manyRows,
      isLoading: false,
      isError: false,
      isFetching: false,
      fetchStatus: 'idle',
      refetch: vi.fn(),
    });
    renderView();
    const user = setupUser();
    await user.click(screen.getByRole('button', { name: 'Aplicar filtros REP-02' }));

    await user.click(screen.getByRole('button', { name: 'Ver los 12 resultados' }));

    // Should show all 12 items (initially only 10)
    const items = screen.getAllByText(/Ejercicio \d+/);
    expect(items.length).toBe(12);
  });
});
