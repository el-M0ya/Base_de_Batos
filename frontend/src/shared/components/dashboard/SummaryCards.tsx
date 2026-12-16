import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import type { BadgeTone } from '../badges/Badge';
import styles from './SummaryCards.module.css';

/** Props of the summary card grid. */
export interface SummaryCardsProps {
  /** Accessible name of the group, e.g. "Resumen de solicitudes". */
  label: string;
  /** The `SummaryCard`s. */
  children: ReactNode;
}

/**
 * Grid of count cards at the top of a screen.
 *
 * @remarks
 * A description list (`dl`), so screen readers announce each label with its number.
 *
 * @example
 * ```tsx
 * <SummaryCards label="Resumen de solicitudes">
 *   <SummaryCard label="Resueltas" value={3} icon={CircleCheck} tone="success" />
 * </SummaryCards>
 * ```
 *
 * @param props - Grid properties.
 */
export function SummaryCards({ label, children }: SummaryCardsProps) {
  return (
    <dl className={styles.grid} aria-label={label}>
      {children}
    </dl>
  );
}

/** Props of one summary card. */
export interface SummaryCardProps {
  /** What it counts, written in uppercase by the style. */
  label: string;
  /** The count, or a dash when it is not known. */
  value: ReactNode;
  /** Decorative icon in the tinted box. */
  icon: LucideIcon;
  /** Status color, shared with the badges; without it the card uses the primary color. */
  tone?: BadgeTone;
}

/**
 * One card: label, count and a tinted icon box.
 *
 * @remarks
 * Inside a `dl` a group may only hold `dt` and `dd`, so the icon lives in the `dd`.
 *
 * @param props - Card properties.
 */
export function SummaryCard({ label, value, icon: Icon, tone }: SummaryCardProps) {
  const className = [styles.card, tone === undefined ? undefined : styles[tone]]
    .filter(Boolean)
    .join(' ');
  return (
    <div className={className}>
      {label && <dt className={styles.label}>{label}</dt>}
      <dd className={styles.value}>
        {value}
        <span className={styles.icon} aria-hidden="true">
          <Icon size={20} />
        </span>
      </dd>
    </div>
  );
}
