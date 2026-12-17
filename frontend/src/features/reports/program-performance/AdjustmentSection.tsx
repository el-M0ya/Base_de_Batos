import { useMemo, useRef, useState, type ReactNode } from 'react';
import { EmptyState } from '../../../shared/components/feedback/EmptyState';
import { SelectField } from '../../../shared/components/forms/SelectField';
import { buildPdfTable } from '../../../shared/export/buildPdfTable';
import { captureChartAsPng } from '../../../shared/export/captureChart';
import type { PdfExportOptions } from '../../../shared/export/exportToPdf';
import { formatPercent } from '../../../shared/i18n/formatPercent';
import { messages } from '../../../shared/i18n/messages';
import type { AdjustmentCohortComparison } from '../api/types';
import { useAdjustmentCohortComparisons } from '../api/useReportsData';
import { ReportCardList } from '../components/ReportCardList';
import { ReportResultsHeader } from '../components/ReportResultsHeader';
import { ReportView, type ReportViewState } from '../components/ReportView';
import type { ReportDefinition } from '../components/reportsRegistry';
import { AdjustmentCard } from './AdjustmentCard';
import {
  filterComparisons,
  filterOptions,
  sortComparisons,
  toAdjustmentPdfRows,
  type AdjustmentFilter,
  type AdjustmentPdfRow,
  type AdjustmentSortKey,
} from './adjustmentData';
import styles from './sections.module.css';

const t = messages.reports.programPerformance.adjustments;
const EMPTY: AdjustmentCohortComparison[] = [];
const SORT_KEYS: readonly AdjustmentSortKey[] = ['difference', 'siteName', 'programName'];

const pdfColumns: { header: string; accessor: keyof AdjustmentPdfRow }[] = [
  { header: t.pdfColumns.site, accessor: 'site' },
  { header: t.pdfColumns.program, accessor: 'program' },
  { header: t.pdfColumns.clients, accessor: 'clients' },
  { header: t.pdfColumns.cohort, accessor: 'cohort' },
  { header: t.pdfColumns.siteAverage, accessor: 'siteAverage' },
  { header: t.pdfColumns.difference, accessor: 'difference' },
];

interface SortState {
  key: AdjustmentSortKey;
  direction: 'asc' | 'desc';
}

/**
 * REP-06c (RF-42): completion of clients who asked for an adjustment against
 * the average of their site for the same program.
 *
 * @remarks
 * The site and program selects sit in the filter bar next to the tabs and
 * stay there (disabled) while loading. One card per site and program.
 *
 * @param tabs - The section tabs, kept in the filter bar.
 */
export function AdjustmentSection({ report, tabs }: { report: ReportDefinition; tabs: ReactNode }) {
  const query = useAdjustmentCohortComparisons();
  const rows = query.data ?? EMPTY;
  const [filter, setFilter] = useState<AdjustmentFilter>({ siteId: '', programId: '' });
  const [sort, setSort] = useState<SortState>({ key: 'difference', direction: 'asc' });
  const cardsRef = useRef<HTMLDivElement>(null);

  const sites = useMemo(() => filterOptions(rows, (row) => [row.siteId, row.siteName]), [rows]);
  const programs = useMemo(
    () => filterOptions(rows, (row) => [row.programId, row.programName]),
    [rows],
  );
  const visible = useMemo(
    () => sortComparisons(filterComparisons(rows, filter), sort.key, sort.direction),
    [rows, filter, sort],
  );

  let state: ReportViewState = 'ready';
  if (query.isPending) state = 'loading';
  else if (query.isError) state = 'error';
  else if (rows.length === 0) state = 'empty';

  const labelOf = (options: { value: string; label: string }[], value: string, all: string) =>
    options.find((option) => option.value === value)?.label ?? all;

  async function buildExport(withChart: boolean): Promise<PdfExportOptions> {
    const options: PdfExportOptions = {
      title: report.title,
      fileName: t.pdfFileName,
      subtitle: `${t.pdfSubtitle} · ${t.pdfFilterSubtitle(
        labelOf(sites, filter.siteId, t.allSites),
        labelOf(programs, filter.programId, t.allPrograms),
      )}`,
      table: buildPdfTable(
        pdfColumns,
        toAdjustmentPdfRows(visible, {
          percent: formatPercent,
          difference: (points) => (points === null ? t.noDifference : t.difference(points)),
        }),
      ),
    };
    if (withChart && cardsRef.current !== null) {
      options.chartImage = await captureChartAsPng(cardsRef.current);
    }
    return options;
  }

  const filters = (
    <div className={styles.filters}>
      {tabs}
      <div className={styles.selects}>
        <SelectField
          label={t.siteFilterLabel}
          options={[{ value: '', label: t.allSites }, ...sites]}
          value={filter.siteId}
          disabled={query.isPending}
          onChange={(event) => setFilter((current) => ({ ...current, siteId: event.target.value }))}
        />
        <SelectField
          label={t.programFilterLabel}
          options={[{ value: '', label: t.allPrograms }, ...programs]}
          value={filter.programId}
          disabled={query.isPending}
          onChange={(event) =>
            setFilter((current) => ({ ...current, programId: event.target.value }))
          }
        />
      </div>
    </div>
  );

  return (
    <ReportView
      report={report}
      state={state}
      filters={filters}
      onRetry={() => void query.refetch()}
      {...(visible.length > 0
        ? {
            getExport: () => buildExport(true),
            getExportWithoutChart: () => buildExport(false),
          }
        : {})}
    >
      {visible.length === 0 ? (
        <EmptyState title={t.filteredEmptyTitle} description={t.filteredEmptyDescription} />
      ) : (
        <div className={styles.results}>
          <ReportResultsHeader
            count={visible.length}
            sortOptions={SORT_KEYS.map((key) => ({ value: key, label: t.sortOptions[key] }))}
            activeSort={sort.key}
            direction={sort.direction}
            onSortChange={(value) => setSort({ key: value as AdjustmentSortKey, direction: 'asc' })}
            onDirectionChange={() =>
              setSort((current) => ({
                ...current,
                direction: current.direction === 'asc' ? 'desc' : 'asc',
              }))
            }
          />
          <div ref={cardsRef}>
            <ReportCardList<AdjustmentCohortComparison>
              items={visible}
              ariaLabel={t.cardsLabel}
              className={styles.cards ?? ''}
              getKey={(row) => `${row.siteId}-${row.programId}`}
              renderItem={({ item }) => <AdjustmentCard row={item} />}
            />
          </div>
        </div>
      )}
    </ReportView>
  );
}
