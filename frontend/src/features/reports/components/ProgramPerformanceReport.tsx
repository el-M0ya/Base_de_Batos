import { useState } from 'react';
import { Activity, Clock } from 'lucide-react';
import { buildPdfTable } from '../../../shared/export/buildPdfTable';
import { sortRows } from '../../../shared/components/DataTable/sortRows';
import type { ColumnDef, SortDirection } from '../../../shared/components/DataTable/columns';
import { EmptyState } from '../../../shared/components/EmptyState';
import { ErrorState } from '../../../shared/components/ErrorState';
import { ExportPdfButton } from '../../../shared/components/ExportPdfButton';
import { LoadingState } from '../../../shared/components/LoadingState';
import { StatusBadge } from '../../../shared/components/StatusBadge';
import { messages } from '../../../shared/i18n/messages';
import {
  useAdjustmentCohortComparisons,
  useExerciseAbandonmentReport,
  useIntensityPerformanceCorrelations,
} from '../useReportsData';
import type { AdjustmentCohortComparison, IntensityPerformanceCorrelation } from '../reportsApi';
import type { ReportDefinition } from '../reportsRegistry';
import type { PdfExportOptions } from '../../../shared/export/exportToPdf';
import { ReportSectionPanel } from './ReportSectionPanel';
import { ReportView } from './ReportView';
import styles from './ProgramPerformanceReport.module.css';

const t = messages.reports.programPerformance;
const EMPTY_CORRELATIONS: IntensityPerformanceCorrelation[] = [];
const EMPTY_COMPARISONS: AdjustmentCohortComparison[] = [];
const correlationStatus: Record<string, string> = t.correlation.statuses;

function formatCorrelation(value: number | null): string {
  return value === null ? messages.common.emptyValue : value.toFixed(2);
}

function formatPercent(value: number | null): string {
  return value === null
    ? messages.common.emptyValue
    : new Intl.NumberFormat('es', { style: 'percent', maximumFractionDigits: 0 }).format(value);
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
  const featuredCorrelation = correlationRows.find((row) => row.correlation !== null) ?? null;
  const [correlationSort, setCorrelationSort] = useState<
    SortState<IntensityPerformanceCorrelation>
  >({ accessor: 'programName', direction: 'asc' });
  const [comparisonSort, setComparisonSort] = useState<SortState<AdjustmentCohortComparison>>({
    accessor: 'programName',
    direction: 'asc',
  });

  function exportSection<T extends object>(
    fileName: string,
    subtitle: string,
    columns: ColumnDef<T>[],
    rows: T[],
    sort: SortState<T>,
  ): () => PdfExportOptions {
    return () => ({
      title: report.title,
      fileName,
      subtitle,
      table: buildPdfTable(columns, sortRows(rows, sort.accessor, sort.direction)),
    });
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
    if (correlationRows.length === 0) return <EmptyState title={t.correlation.emptyTitle} description={t.correlation.emptyDescription} />;
    const featuredValue = featuredCorrelation?.correlation ?? null;
    const relationship =
      featuredValue === null
        ? t.correlation.chartEmptyTitle
        : featuredValue > 0
          ? 'Relación positiva entre intensidad y rendimiento'
          : featuredValue < 0
            ? 'Relación inversa entre intensidad y rendimiento'
            : 'Sin relación lineal observada';

    return (
      <>
        <div className={styles.correlationOverview}>
          <aside className={styles.insightCard} aria-label="Hallazgo principal">
            <span className={styles.eyebrow}>Hallazgo principal</span>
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
                    r = {formatCorrelation(featuredValue)}
                  </strong>
                  <span className={styles.insightObservations}>
                    {featuredCorrelation.observationCount} observaciones
                  </span>
                </div>
                <p className={styles.insightDescription}>{relationship}</p>
              </>
            )}
            <div className={styles.insightFooter}>
              <span>Rango analizado</span>
              <strong>−1.00 a +1.00</strong>
            </div>
          </aside>
          <CorrelationScaleChart rows={correlationRows} />
        </div>
        <div className={styles.tablePanel}>
          <ReportSectionPanel
            columns={correlationColumns}
            rows={correlationRows}
            tableLabel={t.correlation.tableLabel}
            actions={
              <ExportPdfButton
                getExport={exportSection(
                  t.correlation.pdfFileName,
                  t.correlation.pdfSubtitle,
                  correlationColumns,
                  correlationRows,
                  correlationSort,
                )}
              />
            }
            onSortChange={(accessor, direction: SortDirection) => {
              if (accessor !== null && direction !== undefined) setCorrelationSort({ accessor, direction });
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
          <StatusBadge tone="info" icon={Clock}>
            {isDefinitionPending ? t.abandonment.pendingStatus : t.abandonment.unsupportedStatus}
          </StatusBadge>
          <h3>{isDefinitionPending ? t.abandonment.pendingStatus : t.abandonment.unsupportedStatus}</h3>
          <p>{isDefinitionPending ? t.abandonment.pendingDescription : t.abandonment.unsupportedDescription}</p>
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
    if (comparisonRows.length === 0) return <EmptyState title={t.adjustments.emptyTitle} description={t.adjustments.emptyDescription} />;
    return (
      <>
        <AdjustmentComparisonChart rows={comparisonRows} />
        <div className={styles.tablePanel}>
          <ReportSectionPanel
            columns={comparisonColumns}
            rows={comparisonRows}
            tableLabel={t.adjustments.tableLabel}
            actions={
              <ExportPdfButton
                getExport={exportSection(
                  t.adjustments.pdfFileName,
                  t.adjustments.pdfSubtitle,
                  comparisonColumns,
                  comparisonRows,
                  comparisonSort,
                )}
              />
            }
            onSortChange={(accessor, direction: SortDirection) => {
              if (accessor !== null && direction !== undefined) setComparisonSort({ accessor, direction });
            }}
          />
        </div>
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
          <span className={styles.sectionContext}>Coeficiente de Pearson (r)</span>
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
          <span className={styles.sectionContext}>Estado del análisis</span>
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
          <span className={styles.sectionContext}>Comparativa por sede</span>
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
          <span>−1.0</span>
          <span>0.0</span>
          <span>+1.0</span>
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
              <strong>{row.programName} · {row.siteName}</strong>
              <span>
                {row.adjustmentClientCount} {t.adjustments.columns.cohortSize.toLowerCase()}
              </span>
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
