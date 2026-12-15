import { type ReactNode } from 'react';
import { ArrowDownWideNarrow, ArrowUpNarrowWide } from 'lucide-react';
import { messages } from '../../../shared/i18n/messages';
import { SelectField } from '../../../shared/components/forms/SelectField';
import styles from './ReportResultsHeader.module.css';

const t = messages.reports.detail;

/** Props for the report results header. */
export interface ReportResultsHeaderProps {
  /** Number of results to display. */
  count: number;
  /** Available sort options. */
  sortOptions: readonly SortOption[];
  /** Currently active sort option value. */
  activeSort: string;
  /** Current sort direction. */
  direction: 'asc' | 'desc';
  /** Callback when sort option changes. */
  onSortChange: (value: string) => void;
  /** Callback when direction toggle is clicked. */
  onDirectionChange: () => void;
  /** Additional content to render (e.g., filter summary). */
  children?: ReactNode;
}

/** One choice of the sort select. */
export interface SortOption {
  /** Value sent with the form. */
  value: string;
  /** Text the user sees. */
  label: string;
}

/**
 * Header showing result count and sort controls for report results.
 *
 * @remarks
 * Desktop layout: "12 resultados  Ordenar por [Fecha ▾] [↓]"
 * Mobile: stacks vertically with full-width controls.
 */
export function ReportResultsHeader({
  count,
  sortOptions,
  activeSort,
  direction,
  onSortChange,
  onDirectionChange,
  children,
}: ReportResultsHeaderProps) {
  return (
    <header className={styles.header} aria-labelledby="results-heading">
      <h2 id="results-heading" className={styles.count}>
        {messages.reports.detail.resultsCount(count)}
      </h2>
      <div className={styles.controls}>
        <SelectField
          label="Ordenar por"
          options={sortOptions}
          value={activeSort}
          onChange={(e) => onSortChange(e.target.value)}
          className={styles.sortSelect}
        />
        <button
          type="button"
          className={styles.directionButton}
          onClick={onDirectionChange}
          aria-label={direction === 'asc' ? t.sortDescending : t.sortAscending}
          aria-pressed={direction === 'desc'}
        >
          {direction === 'asc' ? (
            <ArrowUpNarrowWide size={18} aria-hidden="true" />
          ) : (
            <ArrowDownWideNarrow size={18} aria-hidden="true" />
          )}
        </button>
      </div>
      {children && <div className={styles.extra}>{children}</div>}
    </header>
  );
}
