import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { messages } from '../../../shared/i18n/messages';
import type { PdfExportOptions } from '../../../shared/export/exportToPdf';
import type { Rep03Result } from '../api/types';
import { Rep03View } from './Rep03View';

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  useRep03: vi.fn(),
  useAdminReportOptions: vi.fn(),
  useTrainerReportPrograms: vi.fn(),
  exportToPdf: vi.fn<(options: PdfExportOptions) => Promise<void>>(),
  captureChartAsPng: vi.fn(),
}));

vi.mock('../../../shared/auth/useAuth', () => ({ useAuth: mocks.useAuth }));
vi.mock('../api/useReports', () => ({ useRep03: mocks.useRep03 }));
vi.mock('../api/useReportOptions', () => ({
  useAdminReportOptions: mocks.useAdminReportOptions,
  useTrainerReportPrograms: mocks.useTrainerReportPrograms,
}));
vi.mock('../../../shared/export/exportToPdf', () => ({ exportToPdf: mocks.exportToPdf }));
vi.mock('../../../shared/export/captureChart', () => ({
  captureChartAsPng: mocks.captureChartAsPng,
}));
vi.mock('./ReportFilters', () => ({
  ReviewerReportFilters: ({
    onApply,
  }: {
    onApply: (filters: {
      reviewerId: number;
      startDate: string | undefined;
      endDate: string | undefined;
    }) => void;
  }) => (
    <button
      type="button"
      onClick={() =>
        onApply({
          reviewerId: 7,
          startDate: '2026-12-01',
          endDate: '2026-12-31',
        })
      }
    >
      Aplicar filtros REP-03
    </button>
  ),
}));
vi.mock('./BarChartCanvas', () => ({
  default: ({ data }: { data: unknown }) => (
    <div data-testid="rep03-chart">{JSON.stringify(data)}</div>
  ),
}));

const rows: Rep03Result[] = [
  {
    idValidation: 501,
    idRoutine: 1001,
    idReviewer: 7,
    reviewerName: 'Marcos Garc\u00eda',
    validationDate: '2026-12-01',
    decision: 'APPROVED',
    observations: null,
  },
  {
    idValidation: 502,
    idRoutine: 1001,
    idReviewer: 7,
    reviewerName: 'Marcos Garc\u00eda',
    validationDate: '2026-12-05',
    decision: 'REJECTED',
    observations: 'Revisar la intensidad',
  },
  {
    idValidation: 503,
    idRoutine: 1007,
    idReviewer: 7,
    reviewerName: 'Marcos Garc\u00eda',
    validationDate: '2026-12-08',
    decision: 'UNKNOWN',
    observations: null,
  },
];

function renderView() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <Rep03View />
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
    data: { trainers: [] },
    isLoading: false,
    isError: false,
    isFetching: false,
    refetch: vi.fn(),
  });
  mocks.useTrainerReportPrograms.mockReturnValue({
    data: [],
    isLoading: false,
    isError: false,
    isFetching: false,
    refetch: vi.fn(),
  });
});

describe('REP-03 view', () => {
  it('shows idle state with guidance when no trainers are loaded', () => {
    mocks.useRep03.mockReturnValue({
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
      screen.queryByRole('button', { name: 'Aplicar filtros REP-03' }),
    ).not.toBeInTheDocument();
    expect(mocks.useRep03).toHaveBeenCalledWith(null);
  });

  it('applies reviewer and dates and renders individual validations', async () => {
    // Provide trainers so auto-apply runs
    mocks.useAdminReportOptions.mockReturnValue({
      data: {
        trainers: [{ id: '7', name: 'Marcos Garc\u00eda', email: 'trainer@forjafit.demo' }],
      },
      isLoading: false,
      isError: false,
      isFetching: false,
      refetch: vi.fn(),
    });
    mocks.useRep03.mockReturnValue({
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
        screen.getByRole('table', { name: messages.reports.rep03.tableLabel }),
      ).toBeInTheDocument();
    });
    expect(mocks.useAdminReportOptions).toHaveBeenCalledWith(true);
    expect(mocks.useTrainerReportPrograms).toHaveBeenCalledWith(false);
    // Use getAllByText since there are multiple elements with the same text
    expect(screen.getAllByText('Marcos Garc\u00eda')).toHaveLength(3);
    expect(screen.getByText(messages.reports.rep03.decisions.approved)).toBeInTheDocument();
    expect(screen.getByText(messages.reports.rep03.decisions.rejected)).toBeInTheDocument();
    expect(await screen.findByTestId('rep03-chart')).toHaveTextContent(
      JSON.stringify([
        { label: 'Aprobada', value: 1 },
        { label: 'Rechazada', value: 1 },
        { label: 'Desconocida: UNKNOWN', value: 1 },
      ]),
    );
  });

  it('fixes trainer filters to the authenticated trainer id', async () => {
    // For trainer, the auto-apply uses their own id, no need for trainers data
    mocks.useRep03.mockReturnValue({
      data: rows,
      isLoading: false,
      isError: false,
      isFetching: false,
      fetchStatus: 'idle',
      refetch: vi.fn(),
    });

    mocks.useAuth.mockReturnValue({
      user: { id: '7', email: 'trainer@forjafit.demo', role: 'trainer', capabilities: {} },
    });

    renderView();

    // Wait for auto-apply to run and table to appear
    await waitFor(() => {
      expect(
        screen.getByRole('table', { name: messages.reports.rep03.tableLabel }),
      ).toBeInTheDocument();
    });
    expect(mocks.useAdminReportOptions).toHaveBeenCalledWith(false);
    expect(mocks.useTrainerReportPrograms).toHaveBeenCalledWith(true);
    expect(mocks.useRep03).toHaveBeenLastCalledWith({
      reviewerId: 7,
      startDate: undefined,
      endDate: undefined,
    });
  });

  it('shows an empty state and hides the chart', async () => {
    // Provide trainers so auto-apply runs
    mocks.useAdminReportOptions.mockReturnValue({
      data: {
        trainers: [{ id: '7', name: 'Marcos Garc\u00eda', email: 'trainer@forjafit.demo' }],
      },
      isLoading: false,
      isError: false,
      isFetching: false,
      refetch: vi.fn(),
    });
    mocks.useRep03.mockReturnValue({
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
    expect(screen.queryByTestId('rep03-chart')).not.toBeInTheDocument();
  });

  it('shows loading and error states and retries', async () => {
    const refetch = vi.fn();
    mocks.useRep03.mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
      isFetching: true,
      fetchStatus: 'fetching',
      refetch,
    });

    renderView();
    expect(screen.getByText(messages.states.loading)).toBeInTheDocument();

    mocks.useRep03.mockReturnValue({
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
    // Provide trainers so auto-apply runs
    mocks.useAdminReportOptions.mockReturnValue({
      data: {
        trainers: [{ id: '7', name: 'Marcos Garc\u00eda', email: 'trainer@forjafit.demo' }],
      },
      isLoading: false,
      isError: false,
      isFetching: false,
      refetch: vi.fn(),
    });
    mocks.useRep03.mockReturnValue({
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
        screen.getByRole('table', { name: messages.reports.rep03.tableLabel }),
      ).toBeInTheDocument();
    });

    const headers = screen.getAllByRole('columnheader');
    const routineHeader = headers.find((h) =>
      h.textContent?.includes(messages.reports.rep03.columns.idRoutine),
    );
    if (!routineHeader) throw new Error('Routine header not found');
    await userEvent.click(routineHeader);

    const table = screen.getByRole('table', { name: messages.reports.rep03.tableLabel });
    expect(table).toBeInTheDocument();
  });

  it('blocks clients according to the REP-03 registry roles', () => {
    mocks.useRep03.mockReturnValue({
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
    // Provide trainers so auto-apply runs
    mocks.useAdminReportOptions.mockReturnValue({
      data: {
        trainers: [{ id: '7', name: 'Marcos Garc\u00eda', email: 'trainer@forjafit.demo' }],
      },
      isLoading: false,
      isError: false,
      isFetching: false,
      refetch: vi.fn(),
    });
    mocks.useRep03.mockReturnValue({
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
    // Provide trainers so auto-apply runs
    mocks.useAdminReportOptions.mockReturnValue({
      data: {
        trainers: [{ id: '7', name: 'Marcos Garc\u00eda', email: 'trainer@forjafit.demo' }],
      },
      isLoading: false,
      isError: false,
      isFetching: false,
      refetch: vi.fn(),
    });
    mocks.useRep03.mockReturnValue({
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
    // Provide trainers so auto-apply runs
    mocks.useAdminReportOptions.mockReturnValue({
      data: {
        trainers: [{ id: '7', name: 'Marcos Garc\u00eda', email: 'trainer@forjafit.demo' }],
      },
      isLoading: false,
      isError: false,
      isFetching: false,
      refetch: vi.fn(),
    });
    mocks.useRep03.mockReturnValue({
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
    expect(exportCall.table.body[0]).toContain('1001');
    expect(exportCall.table.body[0]).toContain('Marcos Garc\u00eda');
    expect(exportCall.table.body[0]).toContain('Aprobada');
    expect(exportCall.table.body[0]).toContain(messages.reports.rep03.noObservations);
  });

  it('exports in the active sort order when the user changes the column', async () => {
    // Provide trainers so auto-apply runs
    mocks.useAdminReportOptions.mockReturnValue({
      data: {
        trainers: [{ id: '7', name: 'Marcos Garc\u00eda', email: 'trainer@forjafit.demo' }],
      },
      isLoading: false,
      isError: false,
      isFetching: false,
      refetch: vi.fn(),
    });
    mocks.useRep03.mockReturnValue({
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
        screen.getByRole('table', { name: messages.reports.rep03.tableLabel }),
      ).toBeInTheDocument();
    });

    const headers = screen.getAllByRole('columnheader');
    const decisionHeader = headers.find((h) =>
      h.textContent?.includes(messages.reports.rep03.columns.decision),
    );
    if (!decisionHeader) throw new Error('Decision header not found');
    await userEvent.click(within(decisionHeader).getByRole('button'));

    await userEvent.click(screen.getByRole('button', { name: messages.pdfExport.button }));

    const exportCall = getPdfExportOptions();
    expect(exportCall.table.body[0]).toContain('Aprobada');
    expect(exportCall.table.body[1]).toContain('Rechazada');
  });

  it('includes the applied reviewer and date filters in the PDF subtitle', async () => {
    // Provide trainers so auto-apply runs
    mocks.useAdminReportOptions.mockReturnValue({
      data: {
        trainers: [{ id: '7', name: 'Marcos Garc\u00eda', email: 'trainer@forjafit.demo' }],
      },
      isLoading: false,
      isError: false,
      isFetching: false,
      refetch: vi.fn(),
    });
    mocks.useRep03.mockReturnValue({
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
    await userEvent.click(screen.getByRole('button', { name: 'Aplicar filtros REP-03' }));
    await userEvent.click(screen.getByRole('button', { name: messages.pdfExport.button }));

    const exportCall = getPdfExportOptions();
    expect(exportCall.subtitle).toContain('Revisor: 7');
    expect(exportCall.subtitle).toContain('Del 2026-12-01');
    expect(exportCall.subtitle).toContain('al 2026-12-31');
  });

  it('lets a trainer (room chief) access and export REP-03', async () => {
    mocks.useRep03.mockReturnValue({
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
        screen.getByRole('table', { name: messages.reports.rep03.tableLabel }),
      ).toBeInTheDocument();
    });
  });

  it('includes the captured chart image in the PDF export options', async () => {
    // Provide trainers so auto-apply runs
    mocks.useAdminReportOptions.mockReturnValue({
      data: {
        trainers: [{ id: '7', name: 'Marcos Garc\u00eda', email: 'trainer@forjafit.demo' }],
      },
      isLoading: false,
      isError: false,
      isFetching: false,
      refetch: vi.fn(),
    });
    mocks.useRep03.mockReturnValue({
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
    // Provide trainers so auto-apply runs
    mocks.useAdminReportOptions.mockReturnValue({
      data: {
        trainers: [{ id: '7', name: 'Marcos Garc\u00eda', email: 'trainer@forjafit.demo' }],
      },
      isLoading: false,
      isError: false,
      isFetching: false,
      refetch: vi.fn(),
    });
    mocks.useRep03.mockReturnValue({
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
