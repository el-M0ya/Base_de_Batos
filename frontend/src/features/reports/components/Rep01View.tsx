import { useEffect, useState, useRef } from 'react';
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
import { ReportView, type ReportViewState } from './ReportView';
import { groupRep01ByIntensity } from './rep01Data';
import { useAdminReportOptions, useTrainerReportPrograms } from '../api/useReportOptions';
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
  const [sort, setSort] = useState<ActiveSort>({
    accessor: 'trainerName',
    direction: 'asc',
  });
  const chartRef = useRef<HTMLDivElement>(null);
  const query = useRep01({
    programId: applied?.programId ?? null,
    startDate: applied?.startDate,
    endDate: applied?.endDate,
  });

  // Automatic program preselection for REP-01
  const adminOptions = useAdminReportOptions();
  const trainerOptions = useTrainerReportPrograms();
  const [hasAutoApplied, setHasAutoApplied] = useState(false);

  useEffect(() => {
    if (hasAutoApplied) return;
    if (adminOptions.isLoading || trainerOptions.isLoading) return;
    if (adminOptions.isError || trainerOptions.isError) return;

    let programs: { id: string; name: string }[] = [];
    if (user?.role === 'administrator' && adminOptions.data?.programs) {
      programs = adminOptions.data.programs.map((p) => ({ id: p.id, name: p.name }));
    } else if (user?.role === 'trainer' && trainerOptions.data) {
      programs = trainerOptions.data.map((p) => ({ id: String(p.id), name: p.name }));
    }

    if (programs.length === 0) return;

    // Sort alphabetically by name, Spanish locale, accent-insensitive
    programs.sort((a, b) => a.name.localeCompare(b.name, 'es', { sensitivity: 'base' }));

    const firstProgram = programs[0];
    if (!firstProgram) return;

    const firstProgramId = Number(firstProgram.id);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setApplied({
      programId: firstProgramId,
      startDate: undefined,
      endDate: undefined,
    });
    setHasAutoApplied(true);
  }, [
    user?.role,
    adminOptions.data?.programs,
    trainerOptions.data,
    adminOptions.isLoading,
    adminOptions.isError,
    trainerOptions.isLoading,
    trainerOptions.isError,
    hasAutoApplied,
  ]);

  if (report === undefined) {
    return <Alert>{messages.reports.detail.notFoundTitle}</Alert>;
  }

  const allowedRoles: UserRole[] = report.roles;
  if (user === null || !allowedRoles.includes(user.role)) {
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
  const chartData = groupRep01ByIntensity(rows);

  async function buildExportOptions(withChart: boolean): Promise<PdfExportOptions> {
    const subtitleParts = [`${t.pdfProgramLabel}: ${applied?.programId ?? ''}`];
    if (applied?.startDate) subtitleParts.push(`Del ${formatDate(applied.startDate)}`);
    if (applied?.endDate) subtitleParts.push(`al ${formatDate(applied.endDate)}`);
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
