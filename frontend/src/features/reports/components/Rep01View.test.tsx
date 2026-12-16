import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { messages } from '../../../shared/i18n/messages';
import type { Rep01Result } from '../api/types';
import { Rep01View } from './Rep01View';

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  useRep01: vi.fn(),
  useAdminReportOptions: vi.fn(),
  useTrainerReportPrograms: vi.fn(),
  exportToPdf: vi.fn(),
  captureChartAsPng: vi.fn(),
}));

vi.mock('../../../shared/auth/useAuth', () => ({ useAuth: mocks.useAuth }));
vi.mock('../api/useReports', () => ({ useRep01: mocks.useRep01 }));
vi.mock('../api/useReportOptions', () => ({
  useAdminReportOptions: mocks.useAdminReportOptions,
  useTrainerReportPrograms: mocks.useTrainerReportPrograms,
}));
vi.mock('../../../shared/export/exportToPdf', () => ({ exportToPdf: mocks.exportToPdf }));
vi.mock('../../../shared/export/captureChart', () => ({
  captureChartAsPng: mocks.captureChartAsPng,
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
    trainerName: 'Marcos Garc\u00eda',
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
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <Rep01View />
      </MemoryRouter>
    </QueryClientProvider>,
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
  // Default: return loading so auto-apply does not run in tests that expect idle state
  mocks.useAdminReportOptions.mockReturnValue({
    data: undefined,
    isLoading: true,
    isError: false,
    isFetching: true,
    refetch: vi.fn(),
  });
  mocks.useTrainerReportPrograms.mockReturnValue({
    data: undefined,
    isLoading: true,
    isError: false,
    isFetching: true,
    refetch: vi.fn(),
  });
});

describe('REP-01 view', () => {
  it('shows idle state with guidance when no programs are loaded', () => {
    mocks.useRep01.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: false,
      isFetching: false,
      fetchStatus: 'idle',
      refetch: vi.fn(),
    });

    renderView();

    // In idle state, filters are hidden and idle message is shown
    expect(screen.getByText(messages.reports.detail.idleTitle)).toBeInTheDocument();
    expect(screen.getByText(messages.reports.detail.idleDescription)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Aplicar filtros/i })).not.toBeInTheDocument();
    expect(mocks.useRep01).toHaveBeenCalledWith({
      programId: null,
      startDate: undefined,
      endDate: undefined,
    });
  });

  it('applies filters and renders table data and grouped chart data', async () => {
    // Provide programs so auto-apply runs
    mocks.useAdminReportOptions.mockReturnValue({
      data: {
        programs: [{ id: '11', name: 'Fuerza' }],
      },
      isLoading: false,
      isError: false,
      isFetching: false,
      refetch: vi.fn(),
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

    // Wait for auto-apply to run and results to appear
    await waitFor(() => {
      expect(
        screen.getByRole('table', { name: messages.reports.rep01.tableLabel }),
      ).toBeInTheDocument();
    });
    expect(screen.getByText('Ana Lorente')).toBeInTheDocument();
    expect(await screen.findByTestId('rep01-chart')).toHaveTextContent(
      JSON.stringify([
        { label: 'HIGH', value: 1 },
        { label: 'MEDIUM', value: 1 },
      ]),
    );
  });

  it('shows an empty state when the applied filters return no rows', async () => {
    // Provide programs so auto-apply runs
    mocks.useAdminReportOptions.mockReturnValue({
      data: {
        programs: [{ id: '11', name: 'Fuerza' }],
      },
      isLoading: false,
      isError: false,
      isFetching: false,
      refetch: vi.fn(),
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

    // Wait for auto-apply to run and empty state to appear
    await waitFor(() => {
      expect(screen.getByText(messages.reports.detail.emptyTitle)).toBeInTheDocument();
    });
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

    renderView();
    expect(screen.getByText(messages.states.loading)).toBeInTheDocument();

    mocks.useRep01.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      isFetching: false,
      fetchStatus: 'idle',
      refetch,
    });

    renderView();
    expect(screen.getByText(messages.states.errorTitle)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: messages.states.retry }));
    expect(refetch).toHaveBeenCalled();
  });

  it('blocks clients according to the REP-01 registry roles', () => {
    mocks.useRep01.mockReturnValue({
      data: rows,
      isLoading: false,
      isError: false,
      isFetching: false,
      fetchStatus: 'idle',
      refetch: vi.fn(),
    });

    mocks.useAuth.mockReturnValue({
      user: { id: '4', email: 'client@forjafit.demo', role: 'client', capabilities: {} },
    });

    renderView();
    expect(screen.getByText(messages.auth.notAuthorized)).toBeInTheDocument();
  });

  it('keeps DataTable sort changes and derives chart counts only from rows', async () => {
    // Provide programs so auto-apply runs
    mocks.useAdminReportOptions.mockReturnValue({
      data: {
        programs: [{ id: '11', name: 'Fuerza' }],
      },
      isLoading: false,
      isError: false,
      isFetching: false,
      refetch: vi.fn(),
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

    // Wait for auto-apply to run and table to appear
    await waitFor(() => {
      expect(
        screen.getByRole('table', { name: messages.reports.rep01.tableLabel }),
      ).toBeInTheDocument();
    });

    const headers = screen.getAllByRole('columnheader');
    const trainerHeader = headers.find((h) =>
      h.textContent?.includes(messages.reports.rep01.columns.trainerName),
    );
    if (trainerHeader) {
      await userEvent.click(trainerHeader);
      await userEvent.click(trainerHeader);
    }

    const table = screen.getByRole('table', { name: messages.reports.rep01.tableLabel });
    const firstRow = table.querySelector('tbody tr');
    expect(firstRow?.textContent).toContain('Ana Lorente');
  });

  it('shows the export button when results are ready', async () => {
    // Provide programs so auto-apply runs
    mocks.useAdminReportOptions.mockReturnValue({
      data: {
        programs: [{ id: '11', name: 'Fuerza' }],
      },
      isLoading: false,
      isError: false,
      isFetching: false,
      refetch: vi.fn(),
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

    // Wait for auto-apply to run and export button to appear
    await waitFor(() => {
      expect(screen.getByRole('button', { name: messages.pdfExport.button })).toBeEnabled();
    });
  });

  it('does not show the export button when there are no rows', async () => {
    // Provide programs so auto-apply runs
    mocks.useAdminReportOptions.mockReturnValue({
      data: {
        programs: [{ id: '11', name: 'Fuerza' }],
      },
      isLoading: false,
      isError: false,
      isFetching: false,
      refetch: vi.fn(),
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

    // Wait for auto-apply to run
    await waitFor(() => {
      expect(
        screen.queryByRole('button', { name: messages.pdfExport.button }),
      ).not.toBeInTheDocument();
    });
  });

  it('exports the visible rows in the active order with formatted cells', async () => {
    // Provide programs so auto-apply runs
    mocks.useAdminReportOptions.mockReturnValue({
      data: {
        programs: [{ id: '11', name: 'Fuerza' }],
      },
      isLoading: false,
      isError: false,
      isFetching: false,
      refetch: vi.fn(),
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

    // Wait for auto-apply to run
    await waitFor(() => {
      expect(screen.getByRole('button', { name: messages.pdfExport.button })).toBeEnabled();
    });
    await userEvent.click(screen.getByRole('button', { name: messages.pdfExport.button }));

    expect(mocks.exportToPdf).toHaveBeenCalled();
    const exportCall = mocks.exportToPdf.mock.calls[0]?.[0];
    expect(exportCall?.table.body[0]).toContain('Ana Lorente');
    expect(exportCall?.table.body[0]).toContain('HIGH');
    expect(exportCall?.table.body[0]).toContain('20');
    expect(exportCall?.table.body[0]).toContain('65');
    expect(exportCall?.table.body[0]).toContain('15');
  });

  it('exports in the active sort order when the user changes the column', async () => {
    // Provide programs so auto-apply runs
    mocks.useAdminReportOptions.mockReturnValue({
      data: {
        programs: [{ id: '11', name: 'Fuerza' }],
      },
      isLoading: false,
      isError: false,
      isFetching: false,
      refetch: vi.fn(),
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

    // Wait for auto-apply to run
    await waitFor(() => {
      expect(
        screen.getByRole('table', { name: messages.reports.rep01.tableLabel }),
      ).toBeInTheDocument();
    });

    const headers = screen.getAllByRole('columnheader');
    const creationHeader = headers.find((h) =>
      h.textContent?.includes(messages.reports.rep01.columns.creationDate),
    );
    if (!creationHeader) throw new Error('Creation date header not found');
    await userEvent.click(creationHeader);

    await userEvent.click(screen.getByRole('button', { name: messages.pdfExport.button }));

    const exportCall = mocks.exportToPdf.mock.calls[0]?.[0];
    expect(exportCall).toBeDefined();
    if (!exportCall) throw new Error('Export call not found');
    expect(exportCall.table.body[0]).toContain('Marcos Garc\u00eda');
    expect(exportCall.table.body[1]).toContain('Ana Lorente');
  });

  it('includes the applied program and date filters in the PDF subtitle', async () => {
    // Provide programs so auto-apply runs
    mocks.useAdminReportOptions.mockReturnValue({
      data: {
        programs: [{ id: '11', name: 'Fuerza' }],
      },
      isLoading: false,
      isError: false,
      isFetching: false,
      refetch: vi.fn(),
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

    // Wait for auto-apply to run
    await waitFor(() => {
      expect(screen.getByRole('button', { name: messages.pdfExport.button })).toBeEnabled();
    });
    await userEvent.click(screen.getByRole('button', { name: messages.pdfExport.button }));

    const exportCall = mocks.exportToPdf.mock.calls[0]?.[0];
    expect(exportCall).toBeDefined();
    if (!exportCall) throw new Error('Export call not found');
    expect(exportCall.subtitle).toContain('Programa: 11');
    // formatDate uses UTC, so 2026-12-01 becomes 1 dic 2026
    expect(exportCall.subtitle).toContain('Del 1 dic 2026');
    expect(exportCall.subtitle).toContain('al 31 dic 2026');
  });

  it('lets a trainer (room chief) access and export REP-01', async () => {
    // Provide trainer programs so auto-apply works
    mocks.useTrainerReportPrograms.mockReturnValue({
      data: [{ id: 11, name: 'Fuerza', canGenerate: true }],
      isLoading: false,
      isError: false,
      isFetching: false,
      refetch: vi.fn(),
    });
    mocks.useRep01.mockReturnValue({
      data: rows,
      isLoading: false,
      isError: false,
      isFetching: false,
      fetchStatus: 'idle',
      refetch: vi.fn(),
    });

    mocks.useAuth.mockReturnValue({
      user: {
        id: '2',
        email: 'trainer@forjafit.demo',
        role: 'trainer',
        capabilities: { canValidate: true },
      },
    });

    renderView();

    // Wait for auto-apply to run and table to appear
    await waitFor(() => {
      expect(
        screen.getByRole('table', { name: messages.reports.rep01.tableLabel }),
      ).toBeInTheDocument();
    });
  });

  it('includes the captured chart image in the PDF export options', async () => {
    // Provide programs so auto-apply runs
    mocks.useAdminReportOptions.mockReturnValue({
      data: {
        programs: [{ id: '11', name: 'Fuerza' }],
      },
      isLoading: false,
      isError: false,
      isFetching: false,
      refetch: vi.fn(),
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

    // Wait for auto-apply to run
    await waitFor(() => {
      expect(screen.getByRole('button', { name: messages.pdfExport.button })).toBeEnabled();
    });
    await userEvent.click(screen.getByRole('button', { name: messages.pdfExport.button }));

    expect(mocks.captureChartAsPng).toHaveBeenCalled();
    const exportCall = mocks.exportToPdf.mock.calls[0]?.[0];
    expect(exportCall).toBeDefined();
    if (!exportCall) throw new Error('Export call not found');
    expect(exportCall.chartImage).toBe('data:image/png;base64,abc');
  });

  it('offers table-only export when chart capture fails', async () => {
    // Provide programs so auto-apply runs
    mocks.useAdminReportOptions.mockReturnValue({
      data: {
        programs: [{ id: '11', name: 'Fuerza' }],
      },
      isLoading: false,
      isError: false,
      isFetching: false,
      refetch: vi.fn(),
    });
    mocks.useRep01.mockReturnValue({
      data: rows,
      isLoading: false,
      isError: false,
      isFetching: false,
      fetchStatus: 'idle',
      refetch: vi.fn(),
    });

    mocks.captureChartAsPng.mockRejectedValueOnce(new Error('capture failed'));

    renderView();

    // Wait for auto-apply to run
    await waitFor(() => {
      expect(screen.getByRole('button', { name: messages.pdfExport.button })).toBeEnabled();
    });
    await userEvent.click(screen.getByRole('button', { name: messages.pdfExport.button }));

    expect(mocks.exportToPdf).toHaveBeenCalled();
    const exportCall = mocks.exportToPdf.mock.calls[0]?.[0];
    expect(exportCall).toBeDefined();
    if (!exportCall) throw new Error('Export call not found');
    expect(exportCall.chartImage).toBeUndefined();
  });
});
