import type { ReactNode } from 'react';
import styles from './RecordCard.module.css';

/** Props of the record card. */
export interface RecordCardProps {
  /** Avatar or round icon before the text, e.g. `Avatar` or `ProgramIcon`. */
  leading: ReactNode;
  /** Main text, e.g. the record's name. */
  title: string;
  /** Secondary text in gray under the title, e.g. an address or an email. */
  subtitle?: string | undefined;
  /** Element on the right of the title, usually the "⋯" menu or a badge. */
  trailing?: ReactNode;
  /** Elements of the details row below, in the normal colors (chips, role…). */
  details?: ReactNode;
  /** Secondary fact at the end of the details row in subtle gray, e.g. a date. */
  note?: string | undefined;
}

/**
 * One record of a `RecordList`: icon, title with gray text under it, the
 * "⋯" menu or a badge on the right, and an optional details row.
 *
 * @remarks
 * Same look as the authorization phone cards, on every screen size. Unlike
 * `ListCard` it is not a link: the actions live in the `trailing` menu. The
 * details row only appears when there is something to show. Renders the
 * `<li>` itself, so place it directly inside `RecordList`.
 *
 * @param props - Card properties.
 */
export function RecordCard({ leading, title, subtitle, trailing, details, note }: RecordCardProps) {
  const hasDetails = details !== undefined || note !== undefined;
  return (
    <li className={styles.card}>
      <div className={styles.cardHeader}>
        {leading}
        <div className={styles.titles}>
          <span className={styles.title}>{title}</span>
          {subtitle !== undefined && <span className={styles.subtitle}>{subtitle}</span>}
        </div>
        {trailing}
      </div>
      {hasDetails && (
        <div className={styles.details}>
          {details}
          {note !== undefined && <span className={styles.note}>{note}</span>}
        </div>
      )}
    </li>
  );
}
