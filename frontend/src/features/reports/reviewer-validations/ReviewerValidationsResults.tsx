import { ArrowDownWideNarrow, ArrowUpNarrowWide, CircleCheck, CircleX } from 'lucide-react';
import type { ReactNode } from 'react';
import { ReportCardList } from '../components/ReportCardList';
import { SegmentedBar } from '../../../shared/components/dashboard/SegmentedBar';
import { SummaryCards, SummaryCard } from '../../../shared/components/dashboard/SummaryCards';
import { messages } from '../../../shared/i18n/messages';
import { SelectField } from '../../../shared/components/forms/SelectField';
import type { Rep03Result } from '../api/types';
import {
  buildDecisionSegments,
  getSummaryCounts,
  buildResultsHeaderLabel,
  REVIEWER_VALIDATIONS_SORT_OPTIONS,
  SORT_LABELS,
} from './reviewerValidationsData';
import styles from './ReviewerValidationsResults.module.css';

const t = messages.reports.rep03;

/** Props for the results component. */
export interface ReviewerValidationsResultsProps {
  /** Validation rows to display. */
  rows: readonly Rep03Result[];
  /** Name of the reviewer (for the filter summary). */
  reviewerName: string;
  /** Start date filter (ISO string). */
  startDate: string | undefined;
  /** End date filter (ISO string). */
  endDate: string | undefined;
  /** Current sort accessor. */
  sortBy: keyof Rep03Result;
  /** Current sort direction. */
  sortDirection: 'asc' | 'desc';
  /** Callback when sort option changes. */
  onSortChange: (value: string) => void;
  /** Callback when direction toggle is clicked. */
  onDirectionChange: () => void;
  /** Render function for each validation card. */
  renderCard: (row: Rep03Result) => ReactNode;
}

/**
 * Presentational results component for REP-03.
 *
 * @remarks
 * Renders summary tiles using SummaryCards, segmented decision bar, sort controls, and card list.
 * No data fetching or business logic.
 *
 * @param props - Results properties.
 */
export function ReviewerValidationsResults({
  rows,
  reviewerName,
  startDate,
  endDate,
  sortBy,
  sortDirection,
  onSortChange,
  onDirectionChange,
  renderCard,
}: ReviewerValidationsResultsProps) {
  const summary = getSummaryCounts(rows);
  const segments = buildDecisionSegments(rows);

  const formatDate = (value: string): string => {
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? value
      : new Intl.DateTimeFormat('es', { dateStyle: 'medium', timeZone: 'UTC' }).format(date);
  };

  const filterParts = [`${t.filterReviewerLabel}: ${reviewerName}`];
  if (startDate) filterParts.push(`${t.dateDelimiter} ${formatDate(startDate)}`);
  if (endDate) filterParts.push(`${t.dateUntil} ${formatDate(endDate)}`);

  return (
    <div className={styles.results}>
      <SummaryCards label={t.summaryRegionLabel}>
        <SummaryCard
          label={t.tiles.totalValidations}
          value={summary.total}
          icon={CircleCheck}
          tone="white"
        />
        <SummaryCard
          label={t.tiles.approved}
          value={summary.approved}
          icon={CircleCheck}
          tone="success"
        />
        <SummaryCard
          label={t.tiles.rejected}
          value={summary.rejected}
          icon={CircleX}
          tone="error"
        />
        <SummaryCard
          label={t.tiles.approvalRate}
          value={`${summary.approvalRate} %`}
          icon={CircleCheck}
        />
      </SummaryCards>

      <div className={styles.chartWrapper} aria-label={t.chartAriaLabel}>
        <SegmentedBar label={t.chartAriaLabel} segments={segments} />
      </div>

      <header className={styles.header} aria-labelledby="results-heading">
        <h2 id="results-heading" className={styles.count}>
          {buildResultsHeaderLabel(rows.length, reviewerName)}
        </h2>
        <div className={styles.controls}>
          <SelectField
            label={t.sortLabel}
            options={REVIEWER_VALIDATIONS_SORT_OPTIONS}
            value={String(sortBy)}
            onChange={(e) => onSortChange(e.target.value)}
            className={styles.sortSelect}
          />
          <button
            type="button"
            className={styles.directionButton}
            onClick={onDirectionChange}
            aria-label={sortDirection === 'asc' ? SORT_LABELS.desc : SORT_LABELS.asc}
            aria-pressed={sortDirection === 'desc'}
          >
            {sortDirection === 'asc' ? (
              <ArrowUpNarrowWide size={18} aria-hidden="true" />
            ) : (
              <ArrowDownWideNarrow size={18} aria-hidden="true" />
            )}
          </button>
        </div>
      </header>

      <ReportCardList
        items={rows}
        ariaLabel={t.cardListAriaLabel}
        getKey={(item) => item.idValidation}
        renderItem={({ item }) => renderCard(item)}
      />
    </div>
  );
}
