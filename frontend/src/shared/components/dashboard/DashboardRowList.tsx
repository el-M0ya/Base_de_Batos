import type { ReactNode } from 'react';
import styles from './DashboardRowList.module.css';

/** Props of the dashboard row list. */
export interface DashboardRowListProps {
  /** Accessible name of the list, e.g. "Rutinas que esperan revisión". */
  label: string;
  /** `DashboardRow` items. */
  children: ReactNode;
}

/**
 * List of `DashboardRow` items, separated by thin lines.
 *
 * @param props - List properties.
 */
export function DashboardRowList({ label, children }: DashboardRowListProps) {
  return (
    <ul className={styles.list} aria-label={label}>
      {children}
    </ul>
  );
}
