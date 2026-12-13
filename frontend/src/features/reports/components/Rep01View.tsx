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
import type { Rep01Result } from '../api/types';
import { useRep01 } from '../api/useReports';
import { findReport } from './reportsRegistry';
import { ProgramReportFilters } from './ReportFilters';
import { ReportSectionPanel } from './ReportSectionPanel';
import { ReportView } from './ReportView';
import { groupRep01ByIntensity } from './rep01Data';
import styles from './Rep01View.module.css';

const t = messages.reports.rep01;

interface AppliedRep01Filters {
  programId: number;
  startDate: string | undefined;
  endDate: string | undefined;
}

interface ActiveSort {
  accessor: keyof Rep01Result;
  direction: 'asc' | 'desc';
}

const columns: ColumnDef<Rep01Result>[] = [
  { accessor: 'trainerName', header: t.columns.trainerName },
  { accessor: 'creationDate', header: t.columns.creationDate },
  { accessor: 'status', header: t.columns.status },
  { accessor: 'totalExercises', header: t.columns.totalExercises },
  { accessor: 'intensityLevel', header: t.columns.intensityLevel },
  { accessor: 'cardioRatio', header: t.columns.cardioRatio },
  { accessor: 'strengthRatio', header: t.columns.strengthRatio },
  { accessor: 'flexibilityRatio', header: t.columns.flexibilityRatio },
  {
    accessor: 'coveredMuscleGroupIds',
    header: t.columns.coveredMuscleGroupIds,
    render: (row) => row.coveredMuscleGroupIds.join(', '),
    format: (value) => (Array.isArray(value) ? value.join(', ') : String(value ?? '')),
  },
];

/** Standalone presentational container for REP-01. */
export function Rep01View() {
  const { user } = useAuth();
  const report = findReport('rep-01');
  const [applied, setApplied] = useState<AppliedRep01Filters | null>(null);
  // `DataTable` starts sorting by its first sortable column in ascending
  // order, so the export sort mirrors that: the first PDF export reproduces
  // the exact order the user sees before touching any header.
  const [sort, setSort] = useState<ActiveSort>({
    accessor: 'trainerName',
    direction: 'asc',
  });
  // Ref to the chart container, used to capture it for PDF export.
  const chartRef = useRef<HTMLDivElement>(null);
  const query = useRep01({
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
  const chartData = groupRep01ByIntensity(rows);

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
