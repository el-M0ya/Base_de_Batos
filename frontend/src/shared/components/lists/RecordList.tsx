import type { ReactNode } from 'react';
import styles from './RecordList.module.css';

/** Props of the record list. */
export interface RecordListProps {
  /** Accessible name of the list, e.g. "Sedes". */
  label: string;
  /** Count shown above the cards, e.g. "3 sedes". */
  count: string;
  /** One `RecordCard` per record, already sorted. */
  children: ReactNode;
}

/**
 * A count line and a column of `RecordCard`s, one below the other.
 *
 * @remarks
 * Replaces the tables of the administration screens: the same column works on
 * desktop and phones, so no separate phone layout is needed. Loading and
 * empty states stay with each screen, which knows what to say.
 *
 * @example
 * ```tsx
 * <RecordList label="Sedes" count="2 sedes">
 *   {sites.map((site) => <RecordCard key={site.id} … />)}
 * </RecordList>
 * ```
 *
 * @param props - List properties.
 */
export function RecordList({ label, count, children }: RecordListProps) {
  return (
    <div className={styles.records}>
      <p className={styles.count}>{count}</p>
      <ul className={styles.list} aria-label={label}>
        {children}
      </ul>
    </div>
  );
}
