import { useMemo, useState } from 'react';
import { Clock } from 'lucide-react';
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
import { ChartPanel } from './ChartPanel';
import { ReportSectionPanel } from './ReportSectionPanel';
import { ReportView } from './ReportView';
import styles from './ReportView.module.css';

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
  const [correlationSort, setCorrelationSort] = useState<
    SortState<IntensityPerformanceCorrelation>
  >({ accessor: 'programName', direction: 'asc' });
  const [comparisonSort, setComparisonSort] = useState<SortState<AdjustmentCohortComparison>>({
    accessor: 'programName',
    direction: 'asc',
  });

  const correlationData = useMemo(
    () =>
      correlationRows.flatMap((row) =>
        row.correlation === null ? [] : [{ label: row.programName, value: row.correlation }],
      ),
    [correlationRows],
  );
  const comparisonData = useMemo(
    () =>
      comparisonRows.flatMap((row) =>
        row.adjustmentCohortCompletionRate === null || row.siteAverageCompletionRate === null
          ? []
          : [
              {
                label: `${row.programName} · ${row.siteName}`,
                value: row.adjustmentCohortCompletionRate,
                comparisonValue: row.siteAverageCompletionRate,
              },
            ],
      ),
    [comparisonRows],
  );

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
    return (
      <>
        {correlationData.length > 0 ? (
          <ChartPanel
            title={t.correlation.chartTitle}
            data={correlationData}
            valueLabel={t.correlation.chartValueLabel}
            yDomain={[-1, 1]}
            yTicks={[-1, -0.5, 0, 0.5, 1]}
            referenceLine={0}
            valueFormatter={(value) => value.toFixed(1)}
            barLabelFormatter={(value) => value.toFixed(2)}
          />
        ) : (
          <EmptyState title={t.correlation.chartEmptyTitle} description={t.correlation.chartEmptyDescription} />
        )}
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
      <div>
        <StatusBadge tone="info" icon={Clock}>
          {isDefinitionPending ? t.abandonment.pendingStatus : t.abandonment.unsupportedStatus}
        </StatusBadge>
        <p>{isDefinitionPending ? t.abandonment.pendingDescription : t.abandonment.unsupportedDescription}</p>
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
        {comparisonData.length > 0 ? (
          <ChartPanel
            title={t.adjustments.chartTitle}
            data={comparisonData}
            valueLabel={t.adjustments.cohortSeries}
            comparisonSeriesLabel={t.adjustments.siteSeries}
            comparisonSeriesColor="var(--color-info)"
            yDomain={[0, 1]}
            yTicks={[0, 0.25, 0.5, 0.75, 1]}
            valueFormatter={formatPercent}
          />
        ) : (
          <EmptyState title={t.adjustments.chartEmptyTitle} description={t.adjustments.chartEmptyDescription} />
        )}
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
      </>
    );
  }

  return (
    <ReportView report={report} state="ready">
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>{report.sections?.[0]?.title}</h2>
        {renderCorrelation()}
      </section>
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>{report.sections?.[1]?.title}</h2>
        {renderAbandonment()}
      </section>
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>{report.sections?.[2]?.title}</h2>
        {renderAdjustments()}
      </section>
    </ReportView>
  );
}
