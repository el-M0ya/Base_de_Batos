import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { messages } from '../../../shared/i18n/messages';
import type { PdfExportOptions } from '../../../shared/export/exportToPdf';
import type { Rep02Result } from '../api/types';
import { Rep02View } from './Rep02View';

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  useRep02: vi.fn(),
  useAdminReportOptions: vi.fn(),
  useTrainerReportPrograms: vi.fn(),
  exportToPdf: vi.fn<(options: PdfExportOptions) => Promise<void>>(),
  captureChartAsPng: vi.fn(),
}));

vi.mock('../../../shared/auth/useAuth', () => ({ useAuth: mocks.useAuth }));
vi.mock('../api/useReports', () => ({ useRep02: mocks.useRep02 }));
vi.mock('../api/useReportOptions', () => ({
  useAdminReportOptions: mocks.useAdminReportOptions,
  useTrainerReportPrograms: mocks.useTrainerReportPrograms,
}));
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
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <Rep02View />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

function getPdfExportOptions(): PdfExportOptions {
  expect(mocks.exportToPdf).toHaveBeenCalled();
  const firstCall = mocks.exportToPdf.mock.calls[0];
  if (!firstCall) throw new Error('Expected exportToPdf to have a first call');
  const options = firstCall[0];
  if (!options) throw new Error('Expected exportToPdf to receive export options');
  return options;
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
  mocks.useAdminReportOptions.mockReturnValue({
    data: { programs: [] },
    isLoading: false,
    isError: false,
    isFetching: false,
    refetch: vi.fn(),
  });
  mocks.useTrainerReportPrograms.mockReturnValue({
    data: undefined,
    isLoading: false,
    isError: false,
    isFetching: false,
    refetch: vi.fn(),
  });
});

describe('REP-02 view', () => {
  it('shows idle state with guidance when no programs are loaded', () => {
    mocks.useRep02.mockReturnValue({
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
    expect(
      screen.queryByRole('button', { name: 'Aplicar filtros REP-02' }),
    ).not.toBeInTheDocument();
    expect(mocks.useRep02).toHaveBeenCalledWith(null);
  });

  it('applies filters and renders every exercise combination and chart values', async () => {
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
    mocks.useRep02.mockReturnValue({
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
        screen.getByRole('table', { name: messages.reports.rep02.tableLabel }),
      ).toBeInTheDocument();
    });
    expect(mocks.useAdminReportOptions).toHaveBeenCalledWith(true);
    expect(mocks.useTrainerReportPrograms).toHaveBeenCalledWith(false);
    expect(screen.getAllByText('Sentadilla')).toHaveLength(2);
    expect(screen.getByText('HIGH')).toBeInTheDocument();
    expect(await screen.findByTestId('rep02-chart')).toHaveTextContent(
      JSON.stringify([
        { label: 'Sentadilla \u2014 HIGH \u2014 Piernas', value: 4 },
        { label: 'Sentadilla \u2014 MEDIUM \u2014 Pecho', value: 3 },
      ]),
    );
  });

  it('shows an empty state and hides the chart', async () => {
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
    mocks.useRep02.mockReturnValue({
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

    renderView();
    expect(screen.getByText(messages.states.loading)).toBeInTheDocument();

    mocks.useRep02.mockReturnValue({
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

  it('supports DataTable sorting callbacks', async () => {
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
    mocks.useRep02.mockReturnValue({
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
        screen.getByRole('table', { name: messages.reports.rep02.tableLabel }),
      ).toBeInTheDocument();
    });
    const headers = screen.getAllByRole('columnheader');
    const exerciseHeader = headers.find((h) =>
      h.textContent?.includes(messages.reports.rep02.columns.exerciseName),
    );
    if (!exerciseHeader) throw new Error('Exercise header not found');
    await userEvent.click(within(exerciseHeader).getByRole('button'));

    const table = screen.getByRole('table', { name: messages.reports.rep02.tableLabel });
    expect(table).toBeInTheDocument();
  });

  it('blocks clients according to the REP-02 registry roles', () => {
    mocks.useRep02.mockReturnValue({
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
    mocks.useRep02.mockReturnValue({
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
    mocks.useRep02.mockReturnValue({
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

  it('exports the visible rows in the active order', async () => {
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
    mocks.useRep02.mockReturnValue({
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

    const exportCall = getPdfExportOptions();
    expect(exportCall.table.body[0]).toContain('Sentadilla');
    expect(exportCall.table.body[0]).toContain('HIGH');
    expect(exportCall.table.body[0]).toContain('Piernas');
    expect(exportCall.table.body[0]).toContain('4');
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
    mocks.useRep02.mockReturnValue({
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
        screen.getByRole('table', { name: messages.reports.rep02.tableLabel }),
      ).toBeInTheDocument();
    });

    const headers = screen.getAllByRole('columnheader');
    const usageHeader = headers.find((h) =>
      h.textContent?.includes(messages.reports.rep02.columns.usageCount),
    );
    if (!usageHeader) throw new Error('Usage count header not found');
    await userEvent.click(within(usageHeader).getByRole('button'));

    await userEvent.click(screen.getByRole('button', { name: messages.pdfExport.button }));

    const exportCall = getPdfExportOptions();
    expect(exportCall.table.body[0]).toContain('3');
    expect(exportCall.table.body[1]).toContain('4');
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
    mocks.useRep02.mockReturnValue({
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
    await userEvent.click(screen.getByRole('button', { name: 'Aplicar filtros REP-02' }));
    await userEvent.click(screen.getByRole('button', { name: messages.pdfExport.button }));

    const exportCall = getPdfExportOptions();
    expect(exportCall.subtitle).toContain('Programa: 11');
    expect(exportCall.subtitle).toContain('Del 2026-12-01');
    expect(exportCall.subtitle).toContain('al 2026-12-31');
  });

  it('lets a trainer (room chief) access and export REP-02', async () => {
    // Provide trainer programs so auto-apply works
    mocks.useTrainerReportPrograms.mockReturnValue({
      data: [{ id: 11, name: 'Fuerza', canGenerate: true }],
      isLoading: false,
      isError: false,
      isFetching: false,
      refetch: vi.fn(),
    });
    mocks.useRep02.mockReturnValue({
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
        screen.getByRole('table', { name: messages.reports.rep02.tableLabel }),
      ).toBeInTheDocument();
    });
    expect(mocks.useAdminReportOptions).toHaveBeenCalledWith(false);
    expect(mocks.useTrainerReportPrograms).toHaveBeenCalledWith(true);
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
    mocks.useRep02.mockReturnValue({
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
    const exportCall = getPdfExportOptions();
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
    mocks.useRep02.mockReturnValue({
      data: rows,
      isLoading: false,
      isError: false,
      isFetching: false,
      fetchStatus: 'idle',
      refetch: vi.fn(),
    });

    mocks.captureChartAsPng.mockRejectedValueOnce(new Error('chart-capture: failed'));

    renderView();

    // Wait for auto-apply to run
    await waitFor(() => {
      expect(screen.getByRole('button', { name: messages.pdfExport.button })).toBeEnabled();
    });
    await userEvent.click(screen.getByRole('button', { name: messages.pdfExport.button }));

    expect(await screen.findByRole('alert')).toHaveTextContent(messages.pdfExport.captureFailed);
    await userEvent.click(screen.getByRole('button', { name: messages.pdfExport.exportTableOnly }));
    const exportCall = getPdfExportOptions();
    expect(exportCall.chartImage).toBeUndefined();
  });
});
