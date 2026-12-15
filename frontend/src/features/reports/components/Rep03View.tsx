import { useState, useRef } from 'react';
import { Alert } from '../../../shared/components/feedback/Alert';
import { buildPdfTable } from '../../../shared/export/buildPdfTable';
import { captureChartAsPng } from '../../../shared/export/captureChart';
import type { PdfExportOptions } from '../../../shared/export/exportToPdf';
import { sortRows } from '../../../shared/components/DataTable/sortRows';
import type { ColumnDef } from '../../../shared/components/DataTable/columns';
import { formatDate } from '../../../shared/i18n/formatDate';
import { messages } from '../../../shared/i18n/messages';
import type { UserRole } from '../../../shared/types/roles';
import { useAuth } from '../../../shared/auth/useAuth';
import type { Rep03Result } from '../api/types';
import { useRep03 } from '../api/useReports';
import { findReport } from './reportsRegistry';
import { ReviewerReportFilters } from './ReportFilters';
import { ReportSectionPanel } from './ReportSectionPanel';
import { ReportView } from './ReportView';
import { rep03ChartData, translateRep03Decision } from './rep03Data';
import styles from './Rep03View.module.css';

const t = messages.reports.rep03;

interface AppliedRep03Filters {
  reviewerId: number;
  startDate: string | undefined;
  endDate: string | undefined;
}

interface ActiveSort {
  accessor: keyof Rep03Result;
  direction: 'asc' | 'desc';
}

const columns: ColumnDef<Rep03Result>[] = [
  { accessor: 'idRoutine', header: t.columns.idRoutine },
  { accessor: 'reviewerName', header: t.columns.reviewerName },
  { accessor: 'validationDate', header: t.columns.validationDate },
  {
    accessor: 'decision',
    header: t.columns.decision,
    render: (row) => translateRep03Decision(row.decision),
    format: (value) => translateRep03Decision(String(value ?? '')),
  },
  {
    accessor: 'observations',
    header: t.columns.observations,
    render: (row) => row.observations ?? t.noObservations,
    format: (value) => String(value ?? t.noObservations),
  },
];

/** Standalone view for REP-03. */
export function Rep03View() {
  const { user } = useAuth();
  const report = findReport('rep-03');
  const [applied, setApplied] = useState<AppliedRep03Filters | null>(null);
  const [sort, setSort] = useState<ActiveSort>({
    accessor: 'idRoutine',
    direction: 'asc',
  });
  // Ref to the chart container, used to capture it for PDF export.
  const chartRef = useRef<HTMLDivElement>(null);
  const query = useRep03({
    reviewerId: applied?.reviewerId ?? null,
    startDate: applied?.startDate,
    endDate: applied?.endDate,
  });

  if (report === undefined) {
    return <Alert>{messages.reports.detail.notFoundTitle}</Alert>;
  }

  const allowedRoles: UserRole[] = report.roles;
  if (user === null || !allowedRoles.includes(user.role)) {
    return <Alert>{messages.auth.notAuthorized}</Alert>;
  }

  const reportTitle = report.title;

  let state: 'loading' | 'error' | 'empty' | 'ready';
  if (query.isLoading) state = 'loading';
  else if (query.isError) state = 'error';
  else if (applied === null || query.data === undefined || query.data.length === 0) state = 'empty';
  else state = 'ready';

  const rows = query.data ?? [];
  const chartData = rep03ChartData(rows);

  async function buildExportOptions(withChart: boolean): Promise<PdfExportOptions> {
    const subtitleParts = [`${t.pdfReviewerLabel}: ${applied?.reviewerId ?? ''}`];
    if (applied?.startDate) subtitleParts.push(`Del ${formatDate(applied.startDate)}`);
    if (applied?.endDate) subtitleParts.push(`al ${formatDate(applied.endDate)}`);
    const options: PdfExportOptions = {
      title: reportTitle,
      fileName: t.pdfFileName,
      subtitle: subtitleParts.join(' · '),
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
      filters={<ReviewerReportFilters onApply={(filters) => setApplied(filters)} />}
      getExport={getExport}
      getExportWithoutChart={getExportWithoutChart}
      onRetry={() => void query.refetch()}
    >
      {state === 'ready' && (
        <div className={styles.content}>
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
