import { useMemo, useState } from 'react';
import { Clock } from 'lucide-react';
import { messages } from '../../../shared/i18n/messages';
import { buildPdfTable } from '../../../shared/export/buildPdfTable';
import { sortRows } from '../../../shared/components/DataTable/sortRows';
import type { ColumnDef, SortDirection } from '../../../shared/components/DataTable/columns';
import { Badge } from '../../../shared/components/Badge';
import { formatIntensityLabel, IntensityLabel } from '../../../shared/components/IntensityLabel';
import { StatusBadge } from '../../../shared/components/StatusBadge';
import type { PdfExportOptions } from '../../../shared/export/exportToPdf';
import type { ProgramDistributionRow } from '../reportsApi';
import { useProgramDistributions } from '../useReportsData';
import type { ReportDefinition } from '../reportsRegistry';
import { ReportSectionPanel } from './ReportSectionPanel';
import { ReportView, type ReportViewState } from './ReportView';
import styles from './ProgramDistributionReport.module.css';

const t = messages.reports.programDistribution;
const EMPTY_ROWS: ProgramDistributionRow[] = [];

interface SortState {
  accessor: keyof ProgramDistributionRow;
  direction: 'asc' | 'desc';
}

function formatBalance(value: ProgramDistributionRow[keyof ProgramDistributionRow]): string {
  if (value === true) return t.balanceMet;
  if (value === false) return t.balanceNotMet;
  return t.balancePending;
}

const columns: ColumnDef<ProgramDistributionRow>[] = [
  { accessor: 'programName', header: t.columns.program },
  {
    accessor: 'muscleGroupName',
    header: t.columns.muscleGroup,
    format: (value) => (typeof value === 'string' ? value : t.missingMuscleGroup),
  },
  {
    accessor: 'intensityLevel',
    header: t.columns.intensity,
    format: (value) => formatIntensityLabel(typeof value === 'string' ? value : null),
    render: (row) =>
      row.intensityLevel === null ? (
        messages.common.emptyValue
      ) : (
        <IntensityLabel intensity={row.intensityLevel} />
      ),
  },
  {
    accessor: 'exerciseCount',
    header: t.columns.exerciseCount,
    format: (value) => t.exerciseCountValue(typeof value === 'number' ? value : 0),
    render: (row) => (
      <span className={styles.exerciseCount}>{t.exerciseCountValue(row.exerciseCount)}</span>
    ),
  },
  {
    accessor: 'routineCount',
    header: t.columns.routineCount,
    format: (value) => t.routineCountValue(typeof value === 'number' ? value : 0),
  },
  {
    accessor: 'balanceCriteriaMet',
    header: t.columns.balance,
    format: formatBalance,
    render: (row) =>
      row.balanceCriteriaMet === null ? (
        <StatusBadge tone="info" icon={Clock}>
          {formatBalance(row.balanceCriteriaMet)}
        </StatusBadge>
      ) : (
        <Badge tone={row.balanceCriteriaMet ? 'success' : 'error'} compact>
          {formatBalance(row.balanceCriteriaMet)}
        </Badge>
      ),
  },
];

/** REP-05 detail: query, table, chart and export state for program distributions. */
export function ProgramDistributionReport({ report }: { report: ReportDefinition }) {
  const query = useProgramDistributions();
  const rows = query.data ?? EMPTY_ROWS;
  const [sort, setSort] = useState<SortState>({ accessor: 'programName', direction: 'asc' });

  const chartData = useMemo(() => {
    const totals = new Map<string, { label: string; value: number }>();
    for (const row of rows) {
      const muscleGroup = row.muscleGroupName ?? t.missingMuscleGroup;
      const key = `${row.programId}:${row.muscleGroupId ?? 'none'}`;
      const current = totals.get(key);
      if (current === undefined) {
        totals.set(key, {
          label: `${row.programName} · ${muscleGroup}`,
          value: row.exerciseCount,
        });
      } else {
        current.value += row.exerciseCount;
      }
    }
    return [...totals.values()];
  }, [rows]);

  let state: ReportViewState = 'ready';
  if (query.isPending) state = 'loading';
  else if (query.isError) state = 'error';
  else if (rows.length === 0) state = 'empty';

  function getExport(): PdfExportOptions {
    return {
      title: report.title,
      fileName: t.pdfFileName,
      subtitle: t.pdfSubtitle,
      table: buildPdfTable(columns, sortRows(rows, sort.accessor, sort.direction)),
    };
  }

  return (
    <ReportView
      report={report}
      state={state}
      onRetry={() => void query.refetch()}
      getExport={getExport}
    >
      {state === 'ready' && (
        <ReportSectionPanel
          chart={{ title: t.chartTitle, valueLabel: t.chartValueLabel, data: chartData }}
          columns={columns}
          rows={rows}
          tableLabel={t.tableLabel}
          onSortChange={(accessor, direction: SortDirection) => {
            if (accessor !== null && direction !== undefined) {
              setSort({ accessor, direction });
            }
          }}
        />
      )}
    </ReportView>
  );
}
