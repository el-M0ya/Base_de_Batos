import type { ReactNode } from 'react';
import styles from './RecordCard.module.css';

/** Props of the record card. */
export interface RecordCardProps {
  /** Avatar or round icon before the text, e.g. `Avatar` or `ProgramIcon`. */
  leading: ReactNode;
  /** Main text, e.g. the record's name. */
  title: string;
  /** Short violet label on the right of the title, e.g. the program name. */
  titleAside?: string | undefined;
  /** Secondary text in gray under the title, e.g. an address or an email. */
  subtitle?: string | undefined;
  /** Element on the right of the title, usually the "⋯" menu or a badge. */
  trailing?: ReactNode;
  /** Secondary fact in subtle gray in the bottom-right corner, e.g. a date. */
  note?: string | undefined;
  /** Elements of a details row below, in the normal colors (chips, role…). */
  details?: ReactNode;
}

/**
 * One record of a `RecordList`: icon, title with gray text under it, the
 * "⋯" menu or a badge on the right with an optional gray note under it, and
 * an optional details row.
 *
 * @remarks
 * Same look as the authorization phone cards, on every screen size. Unlike
 * `ListCard` it is not a link: the actions live in the `trailing` menu. The
 * note sits under the menu, in the bottom-right corner; on phones it drops to
 * its own line, still on the right, so the title keeps the width. The details
 * row only appears when there is something to show. Renders the `<li>`
 * itself, so place it directly inside `RecordList`.
 *
 * @param props - Card properties.
 */
export function RecordCard({
  leading,
  title,
  titleAside,
  subtitle,
  trailing,
  note,
  details,
}: RecordCardProps) {
  const headerClass = [styles.cardHeader, note === undefined ? '' : styles.withNote]
    .filter(Boolean)
    .join(' ');
  return (
    <li className={styles.card}>
      <div className={headerClass}>
        <span className={styles.leading}>{leading}</span>
        <div className={styles.titles}>
          {titleAside === undefined ? (
            <span className={styles.title}>{title}</span>
          ) : (
            <span className={styles.titleRow}>
              <span className={styles.title}>{title}</span>
              <span className={styles.titleAside}>{titleAside}</span>
            </span>
          )}
          {subtitle !== undefined && <span className={styles.subtitle}>{subtitle}</span>}
        </div>
        {trailing !== undefined && <span className={styles.trailing}>{trailing}</span>}
        {note !== undefined && <span className={styles.note}>{note}</span>}
      </div>
      {details !== undefined && <div className={styles.details}>{details}</div>}
    </li>
  );
}
