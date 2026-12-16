import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { messages } from '../../../shared/i18n/messages';
import type { Rep01Result } from '../api/types';
import { ProgramRoutinesReportAdmin, ProgramRoutinesReportTrainer } from './ProgramRoutinesReport';

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  useRep01: vi.fn(),
  useAdminReportOptions: vi.fn(),
  useTrainerReportPrograms: vi.fn(),
  useMuscleGroups: vi.fn(),
  exportToPdf: vi.fn(),
  captureChartAsPng: vi.fn(),
  findReport: vi.fn(),
}));

vi.mock('../../../shared/auth/useAuth', () => ({ useAuth: mocks.useAuth }));
vi.mock('../api/useReports', () => ({ useRep01: mocks.useRep01 }));
vi.mock('../api/useReportOptions', () => ({
  useAdminReportOptions: mocks.useAdminReportOptions,
  useTrainerReportPrograms: mocks.useTrainerReportPrograms,
}));
vi.mock('../../../shared/hooks/useMuscleGroups', () => ({
  useMuscleGroups: mocks.useMuscleGroups,
}));
vi.mock('../../../shared/export/exportToPdf', () => ({ exportToPdf: mocks.exportToPdf }));
vi.mock('../../../shared/export/captureChart', () => ({
  captureChartAsPng: mocks.captureChartAsPng,
}));
vi.mock('../components/reportsRegistry', () => ({
  findReport: mocks.findReport,
}));
vi.mock('../components/ReportFilters', () => ({
  ProgramReportFilters: ({
    onApply,
  }: {
    onApply: (filters: { programId: number; startDate?: string; endDate?: string }) => void;
  }) => (
    <button
      type="button"
      onClick={() =>
        onApply({
          programId: 1,
          startDate: '2026-12-01',
          endDate: '2026-12-31',
        })
      }
    >
      Aplicar filtros REP-01
    </button>
  ),
}));

const mockRows: Rep01Result[] = [
  {
    idRoutine: 1001,
    status: 'APPROVED',
    idTrainerCreator: 2,
    trainerName: 'Marcos García',
    creationDate: '2026-11-25',
    totalExercises: 8,
    intensityLevel: 'MEDIUM',
    cardioRatio: 0.3,
    strengthRatio: 0.5,
    flexibilityRatio: 0.2,
    coveredMuscleGroupIds: [1, 2, 3],
    routineName: 'Fuerza tren superior',
  },
  {
    idRoutine: 1007,
    status: 'APPROVED',
    idTrainerCreator: 3,
    trainerName: 'Ana Lorente',
    creationDate: '2026-11-29',
    totalExercises: 10,
    intensityLevel: 'HIGH',
    cardioRatio: 0.2,
    strengthRatio: 0.65,
    flexibilityRatio: 0.15,
    coveredMuscleGroupIds: [2, 4],
    routineName: 'Acondicionamiento completo',
  },
];

function renderAdmin() {
  return render(
    <MemoryRouter>
      <ProgramRoutinesReportAdmin />
    </MemoryRouter>,
  );
}

function renderTrainer() {
  return render(
    <MemoryRouter>
      <ProgramRoutinesReportTrainer />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.exportToPdf.mockReset();
  mocks.exportToPdf.mockResolvedValue(undefined);
  mocks.captureChartAsPng.mockReset();
  mocks.captureChartAsPng.mockResolvedValue('data:image/png;base64,abc');
  mocks.findReport.mockReturnValue({
    id: 'rep-01',
    code: 'REP-01',
    title: 'Rutinas generadas por programa',
    description: 'Desc',
    requirements: ['RF-35'],
    roles: ['administrator', 'trainer'],
    status: 'available',
    icon: {},
    format: 'tableAndChart',
  });
});

describe('ProgramRoutinesReportAdmin', () => {
  it('shows idle when admin has no programs', () => {
    mocks.useAuth.mockReturnValue({
      user: { id: '7', email: 'admin@forjafit.demo', role: 'administrator', capabilities: {} },
    });
    mocks.useAdminReportOptions.mockReturnValue({
      data: { programs: [] },
      isLoading: false,
      isError: false,
      isFetching: false,
      refetch: vi.fn(),
    });
    mocks.useMuscleGroups.mockReturnValue({
      data: [],
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    });
    mocks.useRep01.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: false,
      isFetching: false,
      refetch: vi.fn(),
    });

    renderAdmin();

    expect(screen.getByText(messages.reports.detail.idleTitle)).toBeInTheDocument();
  });

  it('shows loading while admin programs are loading', () => {
    mocks.useAuth.mockReturnValue({
      user: { id: '7', email: 'admin@forjafit.demo', role: 'administrator', capabilities: {} },
    });
    mocks.useAdminReportOptions.mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
      isFetching: true,
      refetch: vi.fn(),
    });
    mocks.useMuscleGroups.mockReturnValue({
      data: [],
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    });
    mocks.useRep01.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: false,
      isFetching: false,
      refetch: vi.fn(),
    });

    renderAdmin();

    expect(screen.getByText(messages.states.loading)).toBeInTheDocument();
  });

  it('shows error when admin programs fail to load', () => {
    mocks.useAuth.mockReturnValue({
      user: { id: '7', email: 'admin@forjafit.demo', role: 'administrator', capabilities: {} },
    });
    mocks.useAdminReportOptions.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      isFetching: false,
      refetch: vi.fn(),
    });
    mocks.useMuscleGroups.mockReturnValue({
      data: [],
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    });
    mocks.useRep01.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: false,
      isFetching: false,
      refetch: vi.fn(),
    });

    renderAdmin();

    expect(screen.getByText(messages.states.retry)).toBeInTheDocument();
  });

  it('auto-preselects first program alphabetically (es-ES) and runs query', async () => {
    mocks.useAuth.mockReturnValue({
      user: { id: '7', email: 'admin@forjafit.demo', role: 'administrator', capabilities: {} },
    });
    mocks.useAdminReportOptions.mockReturnValue({
      data: {
        programs: [
          { id: '2', name: 'Programa B' },
          { id: '1', name: 'Programa A' },
        ],
      },
      isLoading: false,
      isError: false,
      isFetching: false,
      refetch: vi.fn(),
    });
    mocks.useMuscleGroups.mockReturnValue({
      data: [
        { id: 1, name: 'Piernas' },
        { id: 2, name: 'Pecho' },
      ],
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    });
    mocks.useRep01.mockReturnValue({
      data: mockRows,
      isLoading: false,
      isError: false,
      isFetching: false,
      refetch: vi.fn(),
    });

    renderAdmin();

    // Wait for auto-apply to trigger query
    await waitFor(() => {
      expect(mocks.useRep01).toHaveBeenCalledWith({
        programId: 1, // Programa A (alphabetically first)
        startDate: undefined,
        endDate: undefined,
      });
    });
  });
});

describe('ProgramRoutinesReportTrainer', () => {
  it('auto-preselects first trainer program alphabetically (es-ES)', async () => {
    mocks.useAuth.mockReturnValue({
      user: { id: '2', email: 'trainer@forjafit.demo', role: 'trainer', capabilities: {} },
    });
    mocks.useTrainerReportPrograms.mockReturnValue({
      data: [
        { id: 2, name: 'Programa B' },
        { id: 1, name: 'Programa A' },
      ],
      isLoading: false,
      isError: false,
      isFetching: false,
      refetch: vi.fn(),
    });
    mocks.useMuscleGroups.mockReturnValue({
      data: [{ id: 1, name: 'Piernas' }],
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    });
    mocks.useRep01.mockReturnValue({
      data: mockRows,
      isLoading: false,
      isError: false,
      isFetching: false,
      refetch: vi.fn(),
    });

    renderTrainer();

    await waitFor(() => {
      expect(mocks.useRep01).toHaveBeenCalledWith({
        programId: 1, // Programa A (alphabetically first)
        startDate: undefined,
        endDate: undefined,
      });
    });
  });

  it('shows idle when trainer has no programs', () => {
    mocks.useAuth.mockReturnValue({
      user: { id: '2', email: 'trainer@forjafit.demo', role: 'trainer', capabilities: {} },
    });
    mocks.useTrainerReportPrograms.mockReturnValue({
      data: [],
      isLoading: false,
      isError: false,
      isFetching: false,
      refetch: vi.fn(),
    });
    mocks.useMuscleGroups.mockReturnValue({
      data: [],
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    });
    mocks.useRep01.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: false,
      isFetching: false,
      refetch: vi.fn(),
    });

    renderTrainer();

    expect(screen.getByText(messages.reports.detail.idleTitle)).toBeInTheDocument();
  });
});

describe('REP-01 sorting and PDF', () => {
  beforeEach(() => {
    mocks.useAuth.mockReturnValue({
      user: { id: '7', email: 'admin@forjafit.demo', role: 'administrator', capabilities: {} },
    });
    mocks.useAdminReportOptions.mockReturnValue({
      data: { programs: [{ id: '1', name: 'Fuerza general' }] },
      isLoading: false,
      isError: false,
      isFetching: false,
      refetch: vi.fn(),
    });
    mocks.useMuscleGroups.mockReturnValue({
      data: [
        { id: '1', name: 'Piernas' },
        { id: '2', name: 'Pecho' },
        { id: '3', name: 'Espalda' },
        { id: '4', name: 'Hombros' },
      ],
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    });
    mocks.useRep01.mockReturnValue({
      data: mockRows,
      isLoading: false,
      isError: false,
      isFetching: false,
      refetch: vi.fn(),
    });
  });

  it('renders results after auto-apply', async () => {
    renderAdmin();
    await waitFor(() => {
      expect(screen.getByText('Fuerza tren superior')).toBeInTheDocument();
      expect(screen.getByText('Acondicionamiento completo')).toBeInTheDocument();
    });
  });

  it('shows export button when results are ready', async () => {
    renderAdmin();
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Exportar PDF' })).toBeEnabled();
    });
  });

  it('exports PDF with program name and date range in subtitle', async () => {
    renderAdmin();
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Exportar PDF' })).toBeEnabled();
    });
    await userEvent.click(screen.getByRole('button', { name: 'Aplicar filtros REP-01' }));
    await userEvent.click(screen.getByRole('button', { name: 'Exportar PDF' }));

    const options = mocks.exportToPdf.mock.calls[0]?.[0];
    expect(options).toBeDefined();
    expect(options.subtitle).toContain('Fuerza general');
    expect(options.subtitle).toContain('Del 1 dic 2026');
    expect(options.subtitle).toContain('al 31 dic 2026');
  });

  it('includes muscle group names (not numeric IDs) in PDF', async () => {
    renderAdmin();
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Exportar PDF' })).toBeEnabled();
    });
    await userEvent.click(screen.getByRole('button', { name: 'Exportar PDF' }));

    const options = mocks.exportToPdf.mock.calls[0]?.[0];
    const body = options.table.body;
    // Newest routine first (default sort); its muscle groups appear as names
    expect(body[0][9]).toBe('Pecho, Hombros');
  });

  it('captures chart wrapper for PDF', async () => {
    renderAdmin();
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Exportar PDF' })).toBeEnabled();
    });
    await userEvent.click(screen.getByRole('button', { name: 'Exportar PDF' }));

    expect(mocks.captureChartAsPng).toHaveBeenCalledTimes(1);
  });

  it('blocks clients', () => {
    mocks.useAuth.mockReturnValue({
      user: { id: '401', email: 'client@forjafit.demo', role: 'client', capabilities: {} },
    });
    mocks.useAdminReportOptions.mockReturnValue({
      data: { programs: [{ id: '1', name: 'Test' }] },
      isLoading: false,
      isError: false,
      isFetching: false,
      refetch: vi.fn(),
    });
    mocks.useMuscleGroups.mockReturnValue({
      data: [],
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    });
    mocks.useRep01.mockReturnValue({
      data: [],
      isLoading: false,
      isError: false,
      isFetching: false,
      refetch: vi.fn(),
    });

    renderAdmin();

    expect(screen.getByRole('alert')).toHaveTextContent(messages.auth.notAuthorized);
  });
});
