import styles from './DashboardStat.module.css';

/** Props of the dashboard figure. */
export interface DashboardStatProps {
  /** The number, e.g. `3`. */
  value: number;
  /** What it counts, already in singular or plural ("rutinas esperan tu revisión"). */
  label: string;
}

/**
 * Big number with its description, for the count cards of the dashboard.
 *
 * @remarks
 * Both parts live in one paragraph, so it reads as one sentence
 * ("3 rutinas esperan tu revisión") for screen readers and tests.
 */
export function DashboardStat({ value, label }: DashboardStatProps) {
  return (
    <p className={styles.stat}>
      <span className={styles.value}>{value}</span> <span className={styles.label}>{label}</span>
    </p>
  );
}
