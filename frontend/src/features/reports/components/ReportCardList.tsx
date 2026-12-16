import type { ReactNode } from 'react';
import styles from './ReportCardList.module.css';

/** Props for rendering a single card in the list. */
export interface ReportCardListItemProps<T> {
  /** Unique key for the item. */
  key: string;
  /** The item data. */
  item: T;
}

/** Props for the card list. */
export interface ReportCardListProps<T> {
  /** Items to render. */
  items: readonly T[];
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
 * Renders items as a semantic list. The render function receives the item
 * and its key. Unlike DataTable, this is designed for card-based layouts.
 * Does not include sorting or pagination - those are handled by the parent.
<<<<<<< Updated upstream
 *
 * @example
 * ```tsx
 * <ReportCardList
 *   items={rows}
 *   ariaLabel="Rutinas generadas"
 *   renderItem={({ item, key }) => (
 *     <ReportCard key={key} ... />
 *   )}
 * />
 * ```
=======
>>>>>>> Stashed changes
 */
export function ReportCardList<T>({
  items,
  renderItem,
  ariaLabel,
  className,
}: ReportCardListProps<T>) {
  if (items.length === 0) {
    return null;
  }

  return (
    <ul className={[styles.list, className ?? ''].filter(Boolean).join(' ')} aria-label={ariaLabel}>
      {items.map((item, index) => (
        <li key={`${item}-${index}`} className={styles.item}>
          {renderItem({ item, key: `${item}-${index}` })}
        </li>
      ))}
    </ul>
  );
}
