import { useMemo, useRef, useState, type ReactNode } from 'react';
import { EmptyState } from '../../../shared/components/feedback/EmptyState';
import { Button } from '../../../shared/components/forms/Button';
import { buildPdfTable } from '../../../shared/export/buildPdfTable';
import { captureChartAsPng } from '../../../shared/export/captureChart';
import type { PdfExportOptions } from '../../../shared/export/exportToPdf';
import { messages } from '../../../shared/i18n/messages';
import type { IntensityPerformanceCorrelation } from '../api/types';
import { useIntensityPerformanceCorrelations } from '../api/useReportsData';
import { ReportCardList } from '../components/ReportCardList';
import { ReportResultsHeader } from '../components/ReportResultsHeader';
import { ReportView, type ReportViewState } from '../components/ReportView';
import type { ReportDefinition } from '../components/reportsRegistry';
import { CorrelationCard } from './CorrelationCard';
import {
  correlationReading,
  formatCorrelation,
  isCalculated,
  sortCorrelations,
  summarizeCorrelations,
  toCorrelationPdfRows,
  uncalculatedCorrelations,
  type CalculatedCorrelation,
  type CorrelationPdfRow,
  type CorrelationSortKey,
} from './correlationData';
import styles from './sections.module.css';

const t = messages.reports.programPerformance.correlation;
const EMPTY: IntensityPerformanceCorrelation[] = [];
const SORT_KEYS: readonly CorrelationSortKey[] = ['strength', 'programName', 'observationCount'];
const statuses: Record<string, string> = t.statuses;

const pdfColumns: { header: string; accessor: keyof CorrelationPdfRow }[] = [
  { header: t.pdfColumns.program, accessor: 'program' },
  { header: t.pdfColumns.correlation, accessor: 'correlation' },
  { header: t.pdfColumns.reading, accessor: 'reading' },
  { header: t.pdfColumns.observations, accessor: 'observations' },
  { header: t.pdfColumns.status, accessor: 'status' },
];

interface SortState {
  key: CorrelationSortKey;
  direction: 'asc' | 'desc';
}

/**
 * REP-06a (RF-40): per program, the correlation between routine intensity and
 * session completion.
 *
 * @remarks
 * Three tiles, then one card per program with a calculated coefficient. The
 * programs without one (most of them on a young database) wait behind
 * "Mostrar programas sin datos suficientes (n)" so the few results stand out.
 *
 * @param tabs - The section tabs, kept in the filter bar.
 */
export function CorrelationSection({
  report,
  tabs,
}: {
  report: ReportDefinition;
  tabs: ReactNode;
}) {
  const query = useIntensityPerformanceCorrelations();
  const rows = query.data ?? EMPTY;
  const [sort, setSort] = useState<SortState>({ key: 'strength', direction: 'desc' });
  const [showOthers, setShowOthers] = useState(false);
  const cardsRef = useRef<HTMLDivElement>(null);

  const summary = summarizeCorrelations(rows);
  const calculated = useMemo(
    () => sortCorrelations(rows.filter(isCalculated), sort.key, sort.direction),
    [rows, sort],
  );
  const others = useMemo(() => uncalculatedCorrelations(rows), [rows]);

  let state: ReportViewState = 'ready';
  if (query.isPending) state = 'loading';
  else if (query.isError) state = 'error';
  else if (rows.length === 0) state = 'empty';

  async function buildExport(withChart: boolean): Promise<PdfExportOptions> {
    const options: PdfExportOptions = {
      title: report.title,
      fileName: t.pdfFileName,
      subtitle: t.pdfSubtitle,
      table: buildPdfTable(
        pdfColumns,
        toCorrelationPdfRows(calculated, others, {
          reading: correlationReading,
          status: (status) => statuses[status] ?? t.unknownStatus,
          empty: messages.common.emptyValue,
        }),
      ),
    };
    if (withChart && cardsRef.current !== null) {
      options.chartImage = await captureChartAsPng(cardsRef.current);
    }
    return options;
  }

  return (
    <ReportView
      report={report}
      state={state}
      filters={tabs}
      onRetry={() => void query.refetch()}
      {...(rows.length > 0
        ? {
            getExport: () => buildExport(true),
            getExportWithoutChart: () => buildExport(false),
          }
        : {})}
    >
      <div className={styles.results}>
        <dl className={styles.tiles}>
          <div className={styles.tile}>
            <dt className={styles.tileLabel}>{t.tiles.strongest}</dt>
            <dd className={styles.tileValue}>
              {formatCorrelation(
                summary.strongest?.correlation ?? null,
                messages.common.emptyValue,
              )}
            </dd>
            {summary.strongest !== null && (
              <dd className={styles.tileNote}>{summary.strongest.programName}</dd>
            )}
          </div>
          <div className={styles.tile}>
            <dt className={styles.tileLabel}>{t.tiles.withData}</dt>
            <dd className={styles.tileValue}>
              {t.withDataValue(summary.calculated, summary.total)}
            </dd>
          </div>
          <div className={styles.tile}>
            <dt className={styles.tileLabel}>{t.tiles.withoutData}</dt>
            <dd className={styles.tileValue}>{summary.withoutData}</dd>
          </div>
        </dl>

        {calculated.length === 0 ? (
          <EmptyState title={t.noneCalculatedTitle} description={t.noneCalculatedDescription} />
        ) : (
          <>
            <ReportResultsHeader
              count={calculated.length}
              sortOptions={SORT_KEYS.map((key) => ({ value: key, label: t.sortOptions[key] }))}
              activeSort={sort.key}
              direction={sort.direction}
              onSortChange={(value) => {
                const key = value as CorrelationSortKey;
                setSort({ key, direction: key === 'programName' ? 'asc' : 'desc' });
              }}
              onDirectionChange={() =>
                setSort((current) => ({
                  ...current,
                  direction: current.direction === 'asc' ? 'desc' : 'asc',
                }))
              }
            />
            <div ref={cardsRef}>
              <ReportCardList<CalculatedCorrelation>
                items={calculated}
                ariaLabel={t.cardsLabel}
                className={styles.cards ?? ''}
                getKey={(row) => row.programId}
                renderItem={({ item }) => <CorrelationCard row={item} />}
              />
            </div>
          </>
        )}

        {others.length > 0 && (
          <>
            <div className={styles.toggle}>
              <Button
                variant="ghost"
                aria-expanded={showOthers}
                onClick={() => setShowOthers((shown) => !shown)}
              >
                {showOthers ? t.hideWithoutData : t.showWithoutData(others.length)}
              </Button>
            </div>
            {showOthers && (
              <ul className={styles.others} aria-label={t.withoutDataLabel}>
                {others.map((row) => (
                  <li key={row.programId} className={styles.other}>
                    <span className={styles.otherName}>{row.programName}</span>
                    <span>
                      {statuses[row.calculationStatus] ?? t.unknownStatus} ·{' '}
                      {t.observationCount(row.observationCount)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </ReportView>
  );
}
