import { useMemo, useState, useRef, type ReactNode } from 'react';
import { Dumbbell } from 'lucide-react';
import { buildPdfTable } from '../../../shared/export/buildPdfTable';
import { captureChartAsPng } from '../../../shared/export/captureChart';
import type { PdfExportOptions } from '../../../shared/export/exportToPdf';
import { sortRows } from '../../../shared/components/DataTable/sortRows';
import type { ColumnDef, SortDirection } from '../../../shared/components/DataTable/columns';
import { Badge } from '../../../shared/components/badges/Badge';
import { EmptyState } from '../../../shared/components/feedback/EmptyState';
import { ErrorState } from '../../../shared/components/feedback/ErrorState';
import { IntensityLabel } from '../../../shared/components/badges/IntensityLabel';
import { LoadingState } from '../../../shared/components/feedback/LoadingState';
import { formatPercent } from '../../../shared/i18n/formatPercent';
import { messages } from '../../../shared/i18n/messages';
import type { RoutinePerformanceRow } from '../api/types';
import type { ReportDefinition } from '../components/reportsRegistry';
import { getRoutineCompletionTone } from './routinePerformancePresentation';
import { useRoutinePerformance } from '../api/useReportsData';
import { ReportSectionPanel } from '../components/ReportSectionPanel';
import { ReportView } from '../components/ReportView';
import { RoutineCompletionChart } from './RoutineCompletionChart';
import styles from './RoutinePerformanceReport.module.css';

const t = messages.reports.routinePerformance;
const EMPTY_ROWS: RoutinePerformanceRow[] = [];

interface RoutineSort {
  accessor: keyof RoutinePerformanceRow;
  direction: 'asc' | 'desc';
}

interface RoutinePerformanceResultsProps {
  report: ReportDefinition;
  routineId: string | number;
  programName: string;
  intensityLevel: string | null;
  exerciseCount?: number;
  exerciseNames?: string[];
  filters?: ReactNode;
}

const columns: ColumnDef<RoutinePerformanceRow>[] = [
  {
    accessor: 'clientName',
    header: t.columns.client,
    format: (value) => (typeof value === 'string' ? value : t.unknownClient),
  },
  { accessor: 'sessionCount', header: t.columns.sessions },
  { accessor: 'completedSessionCount', header: t.columns.completedSessions },
  {
    accessor: 'completionRate',
    header: t.columns.completionRate,
    format: (value) => formatPercent(typeof value === 'number' ? value : null),
    render: (row) =>
      row.completionRate === null ? (
        messages.common.emptyValue
      ) : (
        <Badge tone={getRoutineCompletionTone(row.completionRate)} compact dot={false}>
          {formatPercent(row.completionRate)}
        </Badge>
      ),
  },
];

/** Selected routine result view: one query feeds the chart, table and PDF. */
export function RoutinePerformanceResults({
  report,
  routineId,
  programName,
  intensityLevel,
  exerciseCount,
  exerciseNames = [],
  filters,
}: RoutinePerformanceResultsProps) {
  const routineIdText = String(routineId);
  const query = useRoutinePerformance(routineIdText);
  const rows = query.data ?? EMPTY_ROWS;
  const [sort, setSort] = useState<RoutineSort>({ accessor: 'clientName', direction: 'asc' });
  const chartRows = useMemo(() => rows.filter((row) => row.completionRate !== null), [rows]);
  const resolvedExerciseNames =
    exerciseNames.length > 0 ? exerciseNames : (rows[0]?.exerciseNames ?? []);
  const visibleExerciseCount = exerciseCount ?? resolvedExerciseNames.length;
  const canExport = !query.isPending && !query.isError && rows.length > 0;
  // Ref to the chart container, used to capture it for PDF export.
  const chartRef = useRef<HTMLDivElement>(null);

  async function buildExportOptions(withChart: boolean): Promise<PdfExportOptions> {
    const options: PdfExportOptions = {
      title: report.title,
      fileName: t.pdfFileName,
      subtitle: `${t.pdfSubtitle} · ${t.routineId} #${routineIdText}`,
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
      state="ready"
      filters={filters}
      {...(canExport ? { getExport, getExportWithoutChart } : {})}
      onRetry={() => void query.refetch()}
    >
      <section className={styles.summary} aria-label={t.summaryLabel}>
        <div className={styles.summaryHeader}>
          <div>
            <span className={styles.fieldLabel}>{t.routineId}</span>
            <strong>#{routineIdText}</strong>
          </div>
          <div>
            <span className={styles.fieldLabel}>{t.program}</span>
            <strong>{programName}</strong>
          </div>
          <div>
            <span className={styles.fieldLabel}>{t.targetIntensity}</span>
            {intensityLevel ? (
              <IntensityLabel intensity={intensityLevel} />
            ) : (
              <strong>{messages.common.emptyValue}</strong>
            )}
          </div>
          <div>
            <span className={styles.fieldLabel}>{t.exercises}</span>
            <strong>{t.exerciseCount(visibleExerciseCount)}</strong>
          </div>
        </div>
        {resolvedExerciseNames.length > 0 && (
          <ul className={styles.exerciseList}>
            {resolvedExerciseNames.map((name, index) => (
              <li key={`${name}-${index}`}>
                <Dumbbell size={18} aria-hidden="true" />
                <span>{name}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {query.isPending ? (
        <LoadingState message={t.loadingPerformance} />
      ) : query.isError ? (
        <ErrorState onRetry={() => void query.refetch()} isRetrying={query.isFetching} />
      ) : rows.length === 0 ? (
        <EmptyState title={t.noPerformanceTitle} description={t.noPerformanceDescription} />
      ) : (
        <>
          {chartRows.length > 0 ? (
            <div ref={chartRef} className={styles.completionChartWrapper}>
              <RoutineCompletionChart rows={chartRows} />
            </div>
          ) : (
            <EmptyState title={t.chartEmptyTitle} description={t.chartEmptyDescription} />
          )}
          <ReportSectionPanel
            columns={columns}
            rows={rows}
            tableLabel={t.tableLabel}
            onSortChange={(accessor, direction: SortDirection) => {
              if (accessor !== null && direction !== undefined) setSort({ accessor, direction });
            }}
          />
        </>
      )}
    </ReportView>
  );
}
