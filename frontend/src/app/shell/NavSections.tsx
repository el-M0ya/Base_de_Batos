import { useId } from 'react';
import { Link } from 'react-router-dom';
import type { MenuSection } from './menu';
import styles from './NavSections.module.css';

/** Props of the grouped navigation menu. */
export interface NavSectionsProps {
  /** Menu groups to render, already filtered for the session. */
  sections: MenuSection[];
  /** Path of the entry to highlight (see `activeMenuPath`). */
  activePath: string | undefined;
  /** `touch` makes every item 48px tall, for the phone drawer. Defaults to `regular`. */
  size?: 'regular' | 'touch';
  /** Called when a link is chosen, e.g. to close the phone drawer. */
  onNavigate?: () => void;
}

/**
 * Grouped navigation menu: a small uppercase heading per group and its links,
 * each with an icon.
 *
 * @remarks
 * Presentational: the container decides which entries are visible and which
 * one is active. The active link gets `aria-current="page"`, the tinted
 * background and the violet left border of the prototype. Each group is a
 * labelled list, so screen readers announce "Gestión, list, 4 items".
 * Used by the desktop sidebar and the phone drawer.
 *
 * @param props - Menu properties.
 */
export function NavSections({
  sections,
  activePath,
  size = 'regular',
  onNavigate,
}: NavSectionsProps) {
  const idPrefix = useId();
  const linkClass = size === 'touch' ? `${styles.link} ${styles.touch}` : styles.link;

  return (
    <div className={styles.sections}>
      {sections.map((section) => {
        const headingId = `${idPrefix}-${section.group}`;
        return (
          <div key={section.group} className={styles.section}>
            <span id={headingId} className={styles.heading}>
              {section.title}
            </span>
            <ul className={styles.list} aria-labelledby={headingId}>
              {section.entries.map((entry) => {
                const Icon = entry.icon;
                const isActive = entry.path === activePath;
                return (
                  <li key={entry.path}>
                    <Link
                      to={entry.path}
                      className={isActive ? `${linkClass} ${styles.active}` : linkClass}
                      aria-current={isActive ? 'page' : undefined}
                      onClick={onNavigate}
                    >
                      <Icon className={styles.icon} size={20} aria-hidden="true" />
                      {entry.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
