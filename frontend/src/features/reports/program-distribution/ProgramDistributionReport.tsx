import { useMemo, useState, useRef } from 'react';
import { Clock } from 'lucide-react';
import { messages } from '../../../shared/i18n/messages';
import { buildPdfTable } from '../../../shared/export/buildPdfTable';
import { captureChartAsPng } from '../../../shared/export/captureChart';
import { sortRows } from '../../../shared/components/DataTable/sortRows';
import type { ColumnDef, SortDirection } from '../../../shared/components/DataTable/columns';
import { Badge } from '../../../shared/components/badges/Badge';
import { EmptyState } from '../../../shared/components/feedback/EmptyState';
import { IntensityLabel } from '../../../shared/components/badges/IntensityLabel';
import { intensityName } from '../../../shared/i18n/intensityName';
import { StatusBadge } from '../../../shared/components/badges/StatusBadge';
import type { PdfExportOptions } from '../../../shared/export/exportToPdf';
import type { ProgramDistributionRow } from '../api/types';
import { useProgramDistributions } from '../api/useReportsData';
import type { ReportDefinition } from '../components/reportsRegistry';
import type { ChartDatum } from '../components/ChartPanel';
import { ReportSectionPanel } from '../components/ReportSectionPanel';
import { ReportView, type ReportViewState } from '../components/ReportView';
import { ToggleChips, type ToggleChipOption } from '../components/ToggleChips';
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
    format: (value) => intensityName(typeof value === 'string' ? value : null),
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

/**
 * Programs present in the rows, once each and sorted by name.
 *
 * @param rows - Distribution rows of every program.
 */
function programsOf(rows: ProgramDistributionRow[]): ToggleChipOption[] {
  const names = new Map<number, string>();
  for (const row of rows) names.set(row.programId, row.programName);
  return [...names]
    .map(([id, label]) => ({ id, label }))
    .sort((a, b) => a.label.localeCompare(b.label, 'es'));
}

/**
 * Chart bars: exercise uses per program and muscle group (intensities summed).
 *
 * @param rows - Distribution rows of the selected programs.
 */
function chartDataOf(rows: ProgramDistributionRow[]): ChartDatum[] {
  const totals = new Map<string, ChartDatum>();
  for (const row of rows) {
    const key = `${row.programId}:${row.muscleGroupId ?? 'none'}`;
    const current = totals.get(key);
    if (current === undefined) {
      const muscleGroup = row.muscleGroupName ?? t.missingMuscleGroup;
      totals.set(key, { label: `${row.programName} · ${muscleGroup}`, value: row.exerciseCount });
    } else {
      current.value += row.exerciseCount;
    }
  }
  return [...totals.values()];
}

/** REP-05 detail: program filter, chart, table and export of the selected programs. */
export function ProgramDistributionReport({ report }: { report: ReportDefinition }) {
  const query = useProgramDistributions();
  const rows = query.data ?? EMPTY_ROWS;
  const [sort, setSort] = useState<SortState>({ accessor: 'programName', direction: 'asc' });
  // `null` until the user touches a chip: every program is compared by default.
  const [chosen, setChosen] = useState<ReadonlySet<number> | null>(null);
  // Ref to the chart container, used to capture it for PDF export.
  const chartRef = useRef<HTMLDivElement>(null);

  const programs = useMemo(() => programsOf(rows), [rows]);
  const selected = useMemo(
    () => chosen ?? new Set(programs.map((program) => program.id)),
    [chosen, programs],
  );
  const visibleRows = useMemo(
    () => rows.filter((row) => selected.has(row.programId)),
    [rows, selected],
  );
  const chartData = useMemo(() => chartDataOf(visibleRows), [visibleRows]);
  const hasChartData = chartData.some((datum) => datum.value > 0);

  let state: ReportViewState = 'ready';
  if (query.isPending) state = 'loading';
  else if (query.isError) state = 'error';
  else if (rows.length === 0) state = 'empty';

  async function buildExportOptions(withChart: boolean): Promise<PdfExportOptions> {
    const programNames = programs
      .filter((program) => selected.has(program.id))
      .map((program) => program.label)
      .join(', ');
    const options: PdfExportOptions = {
      title: report.title,
      fileName: t.pdfFileName,
      subtitle: `${t.pdfSubtitle} · ${t.pdfProgramsSubtitle(programNames)}`,
      table: buildPdfTable(columns, sortRows(visibleRows, sort.accessor, sort.direction)),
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
      onRetry={() => void query.refetch()}
      {...(state === 'ready'
        ? {
            filters: (
              <ToggleChips
                legend={t.filterLegend}
                options={programs}
                selected={selected}
                onChange={setChosen}
              />
            ),
          }
        : {})}
      {...(visibleRows.length > 0 ? { getExport, getExportWithoutChart } : {})}
    >
      {state === 'ready' &&
        (visibleRows.length === 0 ? (
          <EmptyState
            title={t.noProgramsSelectedTitle}
            description={t.noProgramsSelectedDescription}
          />
        ) : (
          <>
            {!hasChartData && (
              <EmptyState title={t.chartEmptyTitle} description={t.chartEmptyDescription} />
            )}
            <ReportSectionPanel
              {...(hasChartData
                ? {
                    chart: { title: t.chartTitle, valueLabel: t.chartValueLabel, data: chartData },
                    chartRef,
                  }
                : { chartRef })}
              columns={columns}
              rows={visibleRows}
              tableLabel={t.tableLabel}
              onSortChange={(accessor, direction: SortDirection) => {
                if (accessor !== null && direction !== undefined) {
                  setSort({ accessor, direction });
                }
              }}
            />
          </>
        ))}
    </ReportView>
  );
}
