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
import type { Rep02Result } from '../api/types';
import { useRep02 } from '../api/useReports';
import { findReport } from './reportsRegistry';
import { ProgramReportFilters } from './ReportFilters';
import { ReportSectionPanel } from './ReportSectionPanel';
import { ReportView } from './ReportView';
import { rep02ChartData } from './rep02Data';
import styles from './Rep02View.module.css';

const t = messages.reports.rep02;

interface AppliedRep02Filters {
  programId: number;
  startDate: string | undefined;
  endDate: string | undefined;
}

interface ActiveSort {
  accessor: keyof Rep02Result;
  direction: 'asc' | 'desc';
}

const columns: ColumnDef<Rep02Result>[] = [
  { accessor: 'exerciseName', header: t.columns.exerciseName },
  { accessor: 'routineIntensity', header: t.columns.routineIntensity },
  { accessor: 'muscleGroupName', header: t.columns.muscleGroupName },
  { accessor: 'usageCount', header: t.columns.usageCount },
];

/** Standalone view for REP-02. */
export function Rep02View() {
  const { user } = useAuth();
  const report = findReport('rep-02');
  const [applied, setApplied] = useState<AppliedRep02Filters | null>(null);
  const [sort, setSort] = useState<ActiveSort>({
    accessor: 'exerciseName',
    direction: 'asc',
  });
  // Ref to the chart container, used to capture it for PDF export.
  const chartRef = useRef<HTMLDivElement>(null);
  const query = useRep02({
    programId: applied?.programId ?? null,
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
  const chartData = rep02ChartData(rows);

  async function buildExportOptions(withChart: boolean): Promise<PdfExportOptions> {
    const subtitleParts = [`${t.pdfProgramLabel}: ${applied?.programId ?? ''}`];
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
      filters={<ProgramReportFilters onApply={(filters) => setApplied(filters)} />}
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
