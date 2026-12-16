import { useEffect, useRef, useState } from 'react';
import { Alert } from '../../../shared/components/feedback/Alert';
import { buildPdfTable } from '../../../shared/export/buildPdfTable';
import { captureChartAsPng } from '../../../shared/export/captureChart';
import type { PdfExportOptions } from '../../../shared/export/exportToPdf';
import { sortRows } from '../../../shared/components/DataTable/sortRows';
import type { ColumnDef } from '../../../shared/components/DataTable/columns';
import { messages } from '../../../shared/i18n/messages';
import type { UserRole } from '../../../shared/types/roles';
import { useAuth } from '../../../shared/auth/useAuth';
import { findReport } from './reportsRegistry';
import { ReportSectionPanel } from './ReportSectionPanel';
import { ReportView, type ReportViewState } from './ReportView';
import { useAdminReportOptions, useTrainerReportPrograms } from '../api/useReportOptions';

/** Shape of a filter payload submitted by a ReportFilters component. */
export interface ReportFiltersPayload {
  /** Program filter, or `undefined` when not applicable. */
  programId?: string | number;
  /** Reviewer filter, or `undefined` when not applicable. */
  reviewerId?: string | number;
  /** ISO date string, or `undefined`. */
  startDate: string | undefined;
  /** ISO date string, or `undefined`. */
  endDate: string | undefined;
}

/** Minimal shape of a report's i18n messages needed by ReportDetailView. */
export interface ReportDetailViewMessages {
  pdfFileName: string;
  chartTitle: string;
  chartValueLabel: string;
  tableLabel: string;
  pdfProgramLabel?: string;
  pdfReviewerLabel?: string;
  noObservations?: string;
  decisions?: { approved: string; rejected: string; unknown: (d: string) => string };
}

/** Configuration for a single report view built on ReportDetailView. */
export interface ReportDetailViewConfig<
  TRow extends object,
  TFilter extends ReportFiltersPayload,
  TMessages extends ReportDetailViewMessages,
> {
  /** Report registry code, e.g. 'rep-01'. */
  code: string;
  /** TanStack Query hook returning the rows for the current filters. */
  useQuery: (filters: TFilter) => {
    data: TRow[] | undefined;
    isLoading: boolean;
    isError: boolean;
    refetch: () => void;
  };
  /** Filter component to render above the results. */
  Filters: React.FC<{ onApply: (filters: TFilter) => void }>;
  /** Table columns. */
  columns: ColumnDef<TRow>[];
  /** Function that turns the current rows into chart data. */
  getChartData: (rows: TRow[]) => Array<{ label: string; value: number }>;
  /** Initial sort state. */
  initialSort: { accessor: keyof TRow; direction: 'asc' | 'desc' };
  /** i18n namespace for this report. */
  t: TMessages;
  /** Function that builds the subtitle parts for PDF export. */
  buildPdfSubtitle: (applied: TFilter | null, t: TMessages) => string[];
  /** Determines if the user can view this report. */
  canView: (user: { role: UserRole; id: string | number } | null) => boolean;
  /**
   * Optional hook that returns the auto-apply filter values.
   * Return `null` to skip auto-apply.
   */
  autoApply?: (
    user: { role: UserRole; id: string | number } | null,
    adminOptions: {
      data:
        | { programs?: { id: string; name: string }[]; trainers?: { id: string; name: string }[] }
        | undefined;
      isLoading: boolean;
      isError: boolean;
    },
    trainerOptions: {
      data: { id: number; name: string }[] | undefined;
      isLoading: boolean;
      isError: boolean;
    },
  ) => TFilter | null;
}

/** Presentational detail view shared by REP-01, REP-02, REP-03. */
export function ReportDetailView<
  TRow extends object,
  TFilter extends ReportFiltersPayload,
  TMessages extends ReportDetailViewMessages,
>({ config }: { config: ReportDetailViewConfig<TRow, TFilter, TMessages> }) {
  const {
    code,
    useQuery,
    Filters,
    columns,
    getChartData,
    initialSort,
    t,
    buildPdfSubtitle,
    canView,
    autoApply,
  } = config;

  const { user } = useAuth();
  const report = findReport(code);
  const [applied, setApplied] = useState<TFilter | null>(null);
  const [sort, setSort] = useState(initialSort);
  const chartRef = useRef<HTMLDivElement>(null);
  const [hasAutoApplied, setHasAutoApplied] = useState(false);

  const query = useQuery(applied as TFilter);

  // Auto-apply logic
  const {
    data: adminOptionsData,
    isLoading: adminOptionsLoading,
    isError: adminOptionsError,
  } = useAdminReportOptions(user?.role === 'administrator');
  const {
    data: trainerOptionsData,
    isLoading: trainerOptionsLoading,
    isError: trainerOptionsError,
  } = useTrainerReportPrograms(user?.role === 'trainer');

  useEffect(() => {
    if (hasAutoApplied) return;
    if (!autoApply) return;
    if (user?.role === 'administrator') {
      if (adminOptionsLoading || adminOptionsError) return;
    } else if (user?.role === 'trainer') {
      if (trainerOptionsLoading || trainerOptionsError) return;
    } else {
      return;
    }

    const filters = autoApply(
      user,
      {
        data: adminOptionsData,
        isLoading: adminOptionsLoading,
        isError: adminOptionsError,
      },
      {
        data: trainerOptionsData,
        isLoading: trainerOptionsLoading,
        isError: trainerOptionsError,
      },
    );

    if (filters !== null) {
      // Defer state updates to avoid synchronous setState in effect
      setTimeout(() => {
        setApplied(filters);
        setHasAutoApplied(true);
      }, 0);
    }
  }, [
    user,
    adminOptionsData,
    adminOptionsLoading,
    adminOptionsError,
    trainerOptionsData,
    trainerOptionsLoading,
    trainerOptionsError,
    hasAutoApplied,
    autoApply,
  ]);

  if (report === undefined) {
    return <Alert>{messages.reports.detail.notFoundTitle}</Alert>;
  }

  if (user === null || !canView(user)) {
    return <Alert>{messages.auth.notAuthorized}</Alert>;
  }

  const reportTitle = report.title;

  let state: ReportViewState;
  if (query.isLoading) state = 'loading';
  else if (query.isError) state = 'error';
  else if (applied === null) state = 'idle';
  else if (query.data === undefined || query.data.length === 0) state = 'empty';
  else state = 'ready';

  const rows = query.data ?? [];
  const chartData = getChartData(rows);

  async function buildExportOptions(withChart: boolean): Promise<PdfExportOptions> {
    const subtitleParts = buildPdfSubtitle(applied, t);
    const options: PdfExportOptions = {
      title: reportTitle,
      fileName: t.pdfFileName,
      subtitle: subtitleParts.join(' \u00b7 '),
      table: buildPdfTable(columns, sortRows(rows, sort.accessor, sort.direction)),
    };
    if (withChart && chartRef.current !== null) {
      options.chartImage = await captureChartAsPng(chartRef.current);
    }
    return options;
  }

  async function getExport(): Promise<PdfExportOptions> {
    return buildExportOptions(true);
  }

  async function getExportWithoutChart(): Promise<PdfExportOptions> {
    return buildExportOptions(false);
  }

  return (
    <ReportView
      report={report}
      state={state}
      filters={<Filters onApply={setApplied} />}
      getExport={getExport}
      getExportWithoutChart={getExportWithoutChart}
      onRetry={() => void query.refetch()}
    >
      {state === 'ready' && (
        <div className="report-detail-content">
          <ReportSectionPanel
            chart={{
              title: t.chartTitle,
              valueLabel: t.chartValueLabel,
              data: chartData,
            }}
            chartRef={chartRef}
            columns={columns}
            rows={rows}
            tableLabel={t.tableLabel}
            onSortChange={(accessor, direction) => {
              if (accessor !== null && direction !== undefined) setSort({ accessor, direction });
            }}
          />
        </div>
      )}
    </ReportView>
  );
}
