import { Badge, type BadgeTone } from './Badge';
import styles from './BadgeList.module.css';

/** One item of the list. */
export interface BadgeListItem {
  /** Stable key (e.g. a database id). */
  id: string | number;
  /** Text of the badge. */
  name: string;
}

/** Props of the badge list. */
export interface BadgeListProps {
  /** Accessible name of the list, e.g. "Programas inscritos". */
  label: string;
  /** Items to show, in order. */
  items: readonly BadgeListItem[];
  /** Color of every badge; defaults to green, the app's tag color. */
  tone?: BadgeTone;
}

/**
 * Wrapping row of badges, e.g. a client's programs or a program's muscle groups.
 *
 * @remarks
 * A real list (`<ul>`), so screen readers announce how many items it holds.
 *
 * @example
 * ```tsx
 * <BadgeList label="Programas inscritos" items={programs} />
 * ```
 *
 * @param props - List properties.
 */
export function BadgeList({ label, items, tone = 'success' }: BadgeListProps) {
  return (
    <ul className={styles.list} aria-label={label}>
      {items.map((item) => (
        <li key={item.id}>
          <Badge tone={tone}>{item.name}</Badge>
        </li>
      ))}
    </ul>
  );
}
