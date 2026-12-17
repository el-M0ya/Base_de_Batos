import type { ReactNode } from 'react';
import styles from './ReportCardList.module.css';

/** Props for rendering a single card in the list. */
export interface ReportCardListItemProps<T> {
  /** The item data. */
  item: T;
}

/** Props for the card list. */
export interface ReportCardListProps<T> {
  /** Items to render. */
  items: readonly T[];
  /** Stable id of an item, used as the React key so sorting keeps each card's DOM node. */
  getKey: (item: T) => string | number;
  /** Render function for each item. */
  renderItem: (props: ReportCardListItemProps<T>) => ReactNode;
  /** Accessible label for the list. */
  ariaLabel: string;
  /** ClassName for additional styling. */
  className?: string;
}

/**
 * Semantic list of report cards using `<ul>` and `<li>`.
 *
 * @remarks
 * Renders items as a semantic list keyed by `getKey`. Unlike DataTable, this is designed for card-based layouts.
 * Does not include sorting or pagination - those are handled by the parent.
 *
 * @example
 * ```tsx
 * <ReportCardList
 *   items={rows}
 *   ariaLabel="Rutinas generadas"
 *   getKey={(row) => row.idRoutine}
 *   renderItem={({ item }) => <ReportCard ... />}
 * />
 * ```
 */
export function ReportCardList<T>({
  items,
  getKey,
  renderItem,
  ariaLabel,
  className,
}: ReportCardListProps<T>) {
  if (items.length === 0) {
    return null;
  }

  return (
    <ul className={[styles.list, className ?? ''].filter(Boolean).join(' ')} aria-label={ariaLabel}>
      {items.map((item) => (
        <li key={getKey(item)} className={styles.item}>
          {renderItem({ item })}
        </li>
      ))}
    </ul>
  );
}
