import { useMemo, useState, type ReactNode } from 'react';
import { Dumbbell } from 'lucide-react';
import { buildPdfTable } from '../../../shared/export/buildPdfTable';
import type { PdfExportOptions } from '../../../shared/export/exportToPdf';
import { sortRows } from '../../../shared/components/DataTable/sortRows';
import type { ColumnDef, SortDirection } from '../../../shared/components/DataTable/columns';
import { Badge } from '../../../shared/components/Badge';
import { EmptyState } from '../../../shared/components/EmptyState';
import { ErrorState } from '../../../shared/components/ErrorState';
import { IntensityLabel } from '../../../shared/components/IntensityLabel';
import { LoadingState } from '../../../shared/components/LoadingState';
import { messages } from '../../../shared/i18n/messages';
import type { RoutinePerformanceRow } from '../reportsApi';
import type { ReportDefinition } from '../reportsRegistry';
import { getRoutineCompletionTone } from '../routinePerformancePresentation';
import { useRoutinePerformance } from '../useReportsData';
import { ReportSectionPanel } from './ReportSectionPanel';
import { ReportView } from './ReportView';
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

function formatPercent(value: number | null): string {
  return value === null
    ? messages.common.emptyValue
    : new Intl.NumberFormat('es', { style: 'percent', maximumFractionDigits: 0 }).format(value);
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
  const chartRows = useMemo(
    () => rows.filter((row) => row.completionRate !== null),
    [rows],
  );
  const resolvedExerciseNames =
    exerciseNames.length > 0 ? exerciseNames : (rows[0]?.exerciseNames ?? []);
  const visibleExerciseCount = exerciseCount ?? resolvedExerciseNames.length;
  const canExport = !query.isPending && !query.isError && rows.length > 0;

  function getExport(): PdfExportOptions {
    return {
      title: report.title,
      fileName: t.pdfFileName,
      subtitle: `${t.pdfSubtitle} · ${t.routineId} #${routineIdText}`,
      table: buildPdfTable(columns, sortRows(rows, sort.accessor, sort.direction)),
    };
  }

  return (
    <ReportView
      report={report}
      state="ready"
      filters={filters}
      onRetry={() => void query.refetch()}
      {...(canExport ? { getExport } : {})}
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
            <RoutineCompletionChart rows={chartRows} />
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
