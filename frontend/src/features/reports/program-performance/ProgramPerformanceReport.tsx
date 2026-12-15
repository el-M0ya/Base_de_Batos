import { useMemo, useState, useRef, type RefObject } from 'react';
import { Activity } from 'lucide-react';
import { buildPdfTable } from '../../../shared/export/buildPdfTable';
import { captureChartAsPng } from '../../../shared/export/captureChart';
import { sortRows } from '../../../shared/components/DataTable/sortRows';
import type { ColumnDef, SortDirection } from '../../../shared/components/DataTable/columns';
import { EmptyState } from '../../../shared/components/feedback/EmptyState';
import { ErrorState } from '../../../shared/components/feedback/ErrorState';
import { ExportPdfButton } from '../../../shared/components/actions/ExportPdfButton';
import { LoadingState } from '../../../shared/components/feedback/LoadingState';
import { SelectField, type SelectOption } from '../../../shared/components/forms/SelectField';
import { formatPercent } from '../../../shared/i18n/formatPercent';
import { messages } from '../../../shared/i18n/messages';
import {
  useAdjustmentCohortComparisons,
  useExerciseAbandonmentReport,
  useIntensityPerformanceCorrelations,
} from '../api/useReportsData';
import type { AdjustmentCohortComparison, IntensityPerformanceCorrelation } from '../api/types';
import type { ReportDefinition } from '../components/reportsRegistry';
import type { PdfExportOptions } from '../../../shared/export/exportToPdf';
import { ReportSectionPanel } from '../components/ReportSectionPanel';
import { ReportView } from '../components/ReportView';
import styles from './ProgramPerformanceReport.module.css';

const t = messages.reports.programPerformance;
const EMPTY_CORRELATIONS: IntensityPerformanceCorrelation[] = [];
const EMPTY_COMPARISONS: AdjustmentCohortComparison[] = [];
const correlationStatus: Record<string, string> = t.correlation.statuses;

// Two decimals with an explicit sign, Spanish style ("+0,75", "-0,40", "0,00").
const correlationFormat = new Intl.NumberFormat('es', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: 'exceptZero',
});

/** Formats a Pearson coefficient, or the empty value when it was not calculated. */
function formatCorrelation(value: number | null): string {
  return value === null ? messages.common.emptyValue : correlationFormat.format(value);
}

/**
 * The calculated coefficient farthest from zero, i.e. the clearest relationship.
 *
 * @param rows - Correlation rows as the API returns them.
 * @returns That row, or `null` when no program has a coefficient.
 */
function strongestCorrelation(
  rows: IntensityPerformanceCorrelation[],
): (IntensityPerformanceCorrelation & { correlation: number }) | null {
  let strongest: (IntensityPerformanceCorrelation & { correlation: number }) | null = null;
  for (const row of rows) {
    const { correlation } = row;
    if (correlation === null) continue;
    if (strongest === null || Math.abs(correlation) > Math.abs(strongest.correlation)) {
      strongest = { ...row, correlation };
    }
  }
  return strongest;
}

/** Plain-language reading of a coefficient's sign. */
function relationshipOf(value: number): string {
  if (value > 0) return t.correlation.relationships.positive;
  if (value < 0) return t.correlation.relationships.negative;
  return t.correlation.relationships.none;
}

const correlationColumns: ColumnDef<IntensityPerformanceCorrelation>[] = [
  { accessor: 'programName', header: t.correlation.columns.program },
  {
    accessor: 'correlation',
    header: t.correlation.columns.correlation,
    format: (value) => formatCorrelation(typeof value === 'number' ? value : null),
  },
  { accessor: 'observationCount', header: t.correlation.columns.observations },
  {
    accessor: 'calculationStatus',
    header: t.correlation.columns.status,
    format: (value) =>
      typeof value === 'string'
        ? (correlationStatus[value] ?? t.correlation.unknownStatus)
        : t.correlation.unknownStatus,
  },
];

const comparisonColumns: ColumnDef<AdjustmentCohortComparison>[] = [
  { accessor: 'programName', header: t.adjustments.columns.program },
  { accessor: 'siteName', header: t.adjustments.columns.site },
  { accessor: 'adjustmentClientCount', header: t.adjustments.columns.cohortSize },
  {
    accessor: 'adjustmentCohortCompletionRate',
    header: t.adjustments.columns.cohortRate,
    format: (value) => formatPercent(typeof value === 'number' ? value : null),
  },
  {
    accessor: 'siteAverageCompletionRate',
    header: t.adjustments.columns.siteRate,
    format: (value) => formatPercent(typeof value === 'number' ? value : null),
  },
];

/**
 * Select options for each distinct id in the rows, sorted by label, after an "all" option.
 *
 * @param rows - Comparison rows.
 * @param pick - Returns the id and label of a row.
 * @param allLabel - Text of the first option (value `''`), e.g. "Todas las sedes".
 */
function optionsOf(
  rows: AdjustmentCohortComparison[],
  pick: (row: AdjustmentCohortComparison) => [number, string],
  allLabel: string,
): SelectOption[] {
  const labels = new Map(rows.map(pick));
  const options = [...labels]
    .map(([id, label]) => ({ value: String(id), label }))
    .sort((a, b) => a.label.localeCompare(b.label, 'es'));
  return [{ value: '', label: allLabel }, ...options];
}

interface SortState<T extends object> {
  accessor: keyof T;
  direction: 'asc' | 'desc';
}

/** REP-06 detail: three independently loaded sections with their own sort and PDF export. */
export function ProgramPerformanceReport({ report }: { report: ReportDefinition }) {
  const correlationQuery = useIntensityPerformanceCorrelations();
  const abandonmentQuery = useExerciseAbandonmentReport();
  const adjustmentsQuery = useAdjustmentCohortComparisons();
  const correlationRows = correlationQuery.data ?? EMPTY_CORRELATIONS;
  const comparisonRows = adjustmentsQuery.data ?? EMPTY_COMPARISONS;
  const featuredCorrelation = strongestCorrelation(correlationRows);
  const [correlationSort, setCorrelationSort] = useState<
    SortState<IntensityPerformanceCorrelation>
  >({ accessor: 'programName', direction: 'asc' });
  const [comparisonSort, setComparisonSort] = useState<SortState<AdjustmentCohortComparison>>({
    accessor: 'programName',
    direction: 'asc',
  });
  // REP-06c filters; '' means "all".
  const [siteFilter, setSiteFilter] = useState('');
  const [programFilter, setProgramFilter] = useState('');
  // Refs to the chart containers, used to capture them for PDF export.
  const correlationChartRef = useRef<HTMLDivElement>(null);
  const comparisonChartRef = useRef<HTMLDivElement>(null);
  const siteOptions = useMemo(
    () => optionsOf(comparisonRows, (row) => [row.siteId, row.siteName], t.adjustments.allSites),
    [comparisonRows],
  );
  const programOptions = useMemo(
    () =>
      optionsOf(
        comparisonRows,
        (row) => [row.programId, row.programName],
        t.adjustments.allPrograms,
      ),
    [comparisonRows],
  );
  const visibleComparisons = useMemo(
    () =>
      comparisonRows.filter(
        (row) =>
          (siteFilter === '' || String(row.siteId) === siteFilter) &&
          (programFilter === '' || String(row.programId) === programFilter),
      ),
    [comparisonRows, siteFilter, programFilter],
  );
  // Bars only make sense for pairs with at least one known rate.
  const chartComparisons = visibleComparisons.filter(
    (row) => row.adjustmentCohortCompletionRate !== null || row.siteAverageCompletionRate !== null,
  );

  async function buildExportOptions<T extends object>(
    withChart: boolean,
    fileName: string,
    subtitle: string,
    columns: ColumnDef<T>[],
    rows: T[],
    sort: SortState<T>,
    chartRef: RefObject<HTMLDivElement | null> | null,
  ): Promise<PdfExportOptions> {
    const options: PdfExportOptions = {
      title: report.title,
      fileName,
      subtitle,
      table: buildPdfTable(columns, sortRows(rows, sort.accessor, sort.direction)),
    };
    if (withChart && chartRef?.current != null) {
      options.chartImage = await captureChartAsPng(chartRef.current);
    }
    return options;
  }

  function renderCorrelation() {
    if (correlationQuery.isPending) return <LoadingState />;
    if (correlationQuery.isError) {
      return (
        <ErrorState
          onRetry={() => void correlationQuery.refetch()}
          isRetrying={correlationQuery.isFetching}
        />
      );
    }
    if (correlationRows.length === 0)
      return (
        <EmptyState title={t.correlation.emptyTitle} description={t.correlation.emptyDescription} />
      );
    return (
      <>
        <div className={styles.correlationOverview}>
          <aside className={styles.insightCard} aria-label={t.correlation.insightLabel}>
            <span className={styles.eyebrow}>{t.correlation.insightLabel}</span>
            {featuredCorrelation === null ? (
              <>
                <h3 className={styles.insightTitle}>{t.correlation.chartEmptyTitle}</h3>
                <p className={styles.insightDescription}>{t.correlation.chartEmptyDescription}</p>
              </>
            ) : (
              <>
                <h3 className={styles.insightTitle}>{featuredCorrelation.programName}</h3>
                <div className={styles.insightMetricRow}>
                  <strong className={styles.insightMetric}>
                    {t.correlation.insightValue(formatCorrelation(featuredCorrelation.correlation))}
                  </strong>
                  <span className={styles.insightObservations}>
                    {t.correlation.observationCount(featuredCorrelation.observationCount)}
                  </span>
                </div>
                <p className={styles.insightDescription}>
                  {relationshipOf(featuredCorrelation.correlation)}
                </p>
              </>
            )}
            <div className={styles.insightFooter}>
              <span>{t.correlation.rangeLabel}</span>
              <strong>
                {t.correlation.rangeValue(formatCorrelation(-1), formatCorrelation(1))}
              </strong>
            </div>
          </aside>
          <div ref={correlationChartRef} className={styles.correlationChartWrapper}>
            <CorrelationScaleChart rows={correlationRows} />
          </div>
        </div>
        <div className={styles.tablePanel}>
          <ReportSectionPanel
            columns={correlationColumns}
            rows={correlationRows}
            tableLabel={t.correlation.tableLabel}
            actions={
              <ExportPdfButton
                getExport={async () =>
                  buildExportOptions(
                    true,
                    t.correlation.pdfFileName,
                    t.correlation.pdfSubtitle,
                    correlationColumns,
                    correlationRows,
                    correlationSort,
                    correlationChartRef,
                  )
                }
                getExportWithoutChart={async () =>
                  buildExportOptions(
                    false,
                    t.correlation.pdfFileName,
                    t.correlation.pdfSubtitle,
                    correlationColumns,
                    correlationRows,
                    correlationSort,
                    null,
                  )
                }
              />
            }
            onSortChange={(accessor, direction: SortDirection) => {
              if (accessor !== null && direction !== undefined)
                setCorrelationSort({ accessor, direction });
            }}
          />
        </div>
      </>
    );
  }

  function renderAbandonment() {
    if (abandonmentQuery.isPending) return <LoadingState />;
    if (abandonmentQuery.isError) {
      return (
        <ErrorState
          onRetry={() => void abandonmentQuery.refetch()}
          isRetrying={abandonmentQuery.isFetching}
        />
      );
    }
    const reportData = abandonmentQuery.data;
    const isDefinitionPending = reportData?.status === 'DEFINITION_PENDING';
    return (
      <div className={styles.pendingPanel}>
        <span className={styles.pendingIcon} aria-hidden="true">
          <Activity size={22} />
        </span>
        <div className={styles.pendingCopy}>
          <h3>
            {isDefinitionPending ? t.abandonment.pendingStatus : t.abandonment.unsupportedStatus}
          </h3>
          <p>
            {isDefinitionPending
              ? t.abandonment.pendingDescription
              : t.abandonment.unsupportedDescription}
          </p>
        </div>
      </div>
    );
  }

  function renderAdjustments() {
    if (adjustmentsQuery.isPending) return <LoadingState />;
    if (adjustmentsQuery.isError) {
      return (
        <ErrorState
          onRetry={() => void adjustmentsQuery.refetch()}
          isRetrying={adjustmentsQuery.isFetching}
        />
      );
    }
    if (comparisonRows.length === 0)
      return (
        <EmptyState title={t.adjustments.emptyTitle} description={t.adjustments.emptyDescription} />
      );
    const selectedLabel = (options: SelectOption[], value: string) =>
      options.find((option) => option.value === value)?.label ?? options[0]?.label ?? '';
    return (
      <>
        <div className={styles.sectionFilters}>
          <SelectField
            label={t.adjustments.siteFilterLabel}
            options={siteOptions}
            value={siteFilter}
            onChange={(event) => setSiteFilter(event.target.value)}
          />
          <SelectField
            label={t.adjustments.programFilterLabel}
            options={programOptions}
            value={programFilter}
            onChange={(event) => setProgramFilter(event.target.value)}
          />
        </div>
        {visibleComparisons.length === 0 ? (
          <EmptyState
            title={t.adjustments.filteredEmptyTitle}
            description={t.adjustments.filteredEmptyDescription}
          />
        ) : (
          <>
            {chartComparisons.length > 0 ? (
              <div ref={comparisonChartRef} className={styles.comparisonChartWrapper}>
                <AdjustmentComparisonChart rows={chartComparisons} />
              </div>
            ) : (
              <EmptyState
                title={t.adjustments.chartEmptyTitle}
                description={t.adjustments.chartEmptyDescription}
              />
            )}
            <div className={styles.tablePanel}>
              <ReportSectionPanel
                columns={comparisonColumns}
                rows={visibleComparisons}
                tableLabel={t.adjustments.tableLabel}
                actions={
                  <ExportPdfButton
                    getExport={async () =>
                      buildExportOptions(
                        true,
                        t.adjustments.pdfFileName,
                        `${t.adjustments.pdfSubtitle} · ${t.adjustments.pdfFilterSubtitle(
                          selectedLabel(siteOptions, siteFilter),
                          selectedLabel(programOptions, programFilter),
                        )}`,
                        comparisonColumns,
                        visibleComparisons,
                        comparisonSort,
                        comparisonChartRef,
                      )
                    }
                    getExportWithoutChart={async () =>
                      buildExportOptions(
                        false,
                        t.adjustments.pdfFileName,
                        `${t.adjustments.pdfSubtitle} · ${t.adjustments.pdfFilterSubtitle(
                          selectedLabel(siteOptions, siteFilter),
                          selectedLabel(programOptions, programFilter),
                        )}`,
                        comparisonColumns,
                        visibleComparisons,
                        comparisonSort,
                        null,
                      )
                    }
                  />
                }
                onSortChange={(accessor, direction: SortDirection) => {
                  if (accessor !== null && direction !== undefined)
                    setComparisonSort({ accessor, direction });
                }}
              />
            </div>
          </>
        )}
      </>
    );
  }

  return (
    <ReportView report={report} state="ready">
      <div className={styles.reportContent}>
        <section className={styles.section} aria-labelledby="rep06-correlation-title">
          <header className={styles.sectionHeading}>
            <div className={styles.sectionLead}>
              <span className={styles.sectionNumber}>01</span>
              <h2 id="rep06-correlation-title" className={styles.sectionTitle}>
                {report.sections?.[0]?.title}
              </h2>
            </div>
            <span className={styles.sectionContext}>{t.sectionContexts.correlation}</span>
          </header>
          {renderCorrelation()}
        </section>
        <section className={styles.section} aria-labelledby="rep06-abandonment-title">
          <header className={styles.sectionHeading}>
            <div className={styles.sectionLead}>
              <span className={styles.sectionNumber}>02</span>
              <h2 id="rep06-abandonment-title" className={styles.sectionTitle}>
                {report.sections?.[1]?.title}
              </h2>
            </div>
            <span className={styles.sectionContext}>{t.sectionContexts.abandonment}</span>
          </header>
          {renderAbandonment()}
        </section>
        <section className={styles.section} aria-labelledby="rep06-adjustments-title">
          <header className={styles.sectionHeading}>
            <div className={styles.sectionLead}>
              <span className={styles.sectionNumber}>03</span>
              <h2 id="rep06-adjustments-title" className={styles.sectionTitle}>
                {report.sections?.[2]?.title}
              </h2>
            </div>
            <span className={styles.sectionContext}>{t.sectionContexts.adjustments}</span>
          </header>
          {renderAdjustments()}
        </section>
      </div>
    </ReportView>
  );
}

function CorrelationScaleChart({ rows }: { rows: IntensityPerformanceCorrelation[] }) {
  return (
    <figure className={styles.chartPanel} aria-labelledby="rep06-correlation-chart-title">
      <figcaption id="rep06-correlation-chart-title" className={styles.chartHeading}>
        <span>{t.correlation.chartTitle}</span>
        <span className={styles.chartLegend}>
          <span className={styles.legendDot} aria-hidden="true" />
          {t.correlation.chartValueLabel}
        </span>
      </figcaption>
      <div className={styles.scaleAxis} aria-hidden="true">
        <span />
        <div className={styles.scaleTicks}>
          <span>{formatCorrelation(-1)}</span>
          <span>{formatCorrelation(0)}</span>
          <span>{formatCorrelation(1)}</span>
        </div>
        <span />
      </div>
      <div className={styles.scaleRows}>
        {rows.map((row) => {
          const value = row.correlation;
          const magnitude = value === null ? 0 : Math.abs(Math.max(-1, Math.min(1, value))) * 50;
          const start = value !== null && value < 0 ? 50 - magnitude : 50;
          return (
            <div className={styles.scaleRow} key={row.programId}>
              <span className={styles.scaleProgram}>{row.programName}</span>
              <div className={styles.scaleTrack} aria-hidden="true">
                {value !== null && (
                  <span
                    className={styles.scaleRange}
                    style={{ left: `${start}%`, width: `${magnitude}%` }}
                  />
                )}
              </div>
              <strong className={value === null ? styles.scaleUnavailable : styles.scaleValue}>
                {formatCorrelation(value)}
              </strong>
            </div>
          );
        })}
      </div>
    </figure>
  );
}

function AdjustmentComparisonChart({ rows }: { rows: AdjustmentCohortComparison[] }) {
  return (
    <figure className={styles.comparisonPanel} aria-labelledby="rep06-adjustment-chart-title">
      <figcaption className={styles.comparisonHeader}>
        <span id="rep06-adjustment-chart-title">{t.adjustments.chartTitle}</span>
        <span className={styles.comparisonLegend}>
          <span className={styles.cohortLegendDot} aria-hidden="true" />
          {t.adjustments.cohortSeries}
          <span className={styles.siteLegendDot} aria-hidden="true" />
          {t.adjustments.siteSeries}
        </span>
      </figcaption>
      <div className={styles.comparisonRows}>
        {rows.map((row) => (
          <div className={styles.comparisonRow} key={`${row.programId}-${row.siteId}`}>
            <div className={styles.comparisonRowHeading}>
              <strong>
                {row.programName} · {row.siteName}
              </strong>
              <span>{t.adjustments.cohortSizeValue(row.adjustmentClientCount)}</span>
            </div>
            <ComparisonBar
              label={t.adjustments.cohortSeries}
              value={row.adjustmentCohortCompletionRate}
              tone="cohort"
            />
            <ComparisonBar
              label={t.adjustments.siteSeries}
              value={row.siteAverageCompletionRate}
              tone="site"
            />
          </div>
        ))}
      </div>
    </figure>
  );
}

function ComparisonBar({
  label,
  value,
  tone,
}: {
  label: string;
  value: number | null;
  tone: 'cohort' | 'site';
}) {
  const percentage = value === null ? null : Math.max(0, Math.min(1, value)) * 100;
  return (
    <div className={styles.comparisonBarRow}>
      <span className={styles.comparisonBarLabel}>{label}</span>
      <span className={styles.comparisonTrack} aria-hidden="true">
        {percentage !== null && (
          <span
            className={tone === 'cohort' ? styles.cohortFill : styles.siteFill}
            style={{ width: `${percentage}%` }}
          />
        )}
      </span>
      <strong className={value === null ? styles.comparisonUnavailable : undefined}>
        {formatPercent(value)}
      </strong>
    </div>
  );
}
