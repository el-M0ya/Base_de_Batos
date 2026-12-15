import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import styles from './DashboardRow.module.css';

/** Props of a dashboard row. */
export interface DashboardRowProps {
  /** Page the row opens. The whole row is the link. */
  to: string;
  /** Main text, e.g. the routine name. */
  title: string;
  /** Small lavender line above the title, e.g. the program name. */
  eyebrow?: string | undefined;
  /** Secondary line under the title: gray text or small chips. */
  meta?: ReactNode;
  /** Icon or avatar before the text, e.g. `ProgramIcon`. */
  leading?: ReactNode;
  /** Element at the end of the row, usually a status badge. */
  trailing?: ReactNode;
}

/**
 * One clickable item inside a dashboard card: icon, text, badge and a chevron.
 *
 * @remarks
 * A lighter cousin of `ListCard`: no border of its own (it already sits in a
 * card), only a violet tint on hover. Render it inside `DashboardRowList`.
 *
 * @param props - Row properties.
 */
export function DashboardRow({ to, title, eyebrow, meta, leading, trailing }: DashboardRowProps) {
  return (
    <li>
      <Link to={to} className={styles.row}>
        {leading !== undefined && <span className={styles.leading}>{leading}</span>}
        <span className={styles.body}>
          {eyebrow !== undefined && <span className={styles.eyebrow}>{eyebrow}</span>}
          <span className={styles.title}>{title}</span>
          {meta !== undefined && <span className={styles.meta}>{meta}</span>}
        </span>
        {trailing !== undefined && <span className={styles.trailing}>{trailing}</span>}
        <ChevronRight className={styles.chevron} size={18} aria-hidden="true" />
      </Link>
    </li>
  );
}
