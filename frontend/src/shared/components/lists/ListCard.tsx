import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import styles from './ListCard.module.css';

/** Props of the list card. */
export interface ListCardProps {
  /** Page the card opens. The whole card is the link. */
  to: string;
  /** Main text, e.g. "Rutina #31". */
  title: string;
  /** Secondary facts shown under the title, separated by "·". */
  meta?: readonly string[];
  /** Icon or avatar before the text, e.g. `ProgramIcon`. */
  leading?: ReactNode;
  /** Element at the end of the row, usually a status badge. */
  trailing?: ReactNode;
}

/**
 * One clickable row of a card list: icon, title, secondary facts, badge and a chevron.
 *
 * @remarks
 * Replaces table rows on screens that only open a detail page: the same card
 * works on desktop and phones (below 40rem the badge moves under the text), so
 * no separate phone layout is needed. Render it inside a `<li>`.
 *
 * @param props - Card properties.
 */
export function ListCard({ to, title, meta = [], leading, trailing }: ListCardProps) {
  return (
    <Link to={to} className={styles.card}>
      {leading !== undefined && <span className={styles.leading}>{leading}</span>}
      <span className={styles.body}>
        <span className={styles.title}>{title}</span>
        {meta.length > 0 && (
          <span className={styles.meta}>
            {meta.map((item, index) => (
              <span key={`${index}-${item}`} className={styles.metaItem}>
                {item}
              </span>
            ))}
          </span>
        )}
      </span>
      {trailing !== undefined && <span className={styles.trailing}>{trailing}</span>}
      <ChevronRight className={styles.chevron} size={18} aria-hidden="true" />
    </Link>
  );
}
