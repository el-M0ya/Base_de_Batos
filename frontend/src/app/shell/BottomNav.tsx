import { Link } from 'react-router-dom';
import { messages } from '../../shared/i18n/messages';
import type { MenuEntry } from '../routes';
import styles from './BottomNav.module.css';

/** Props of the phone bottom tab bar. */
export interface BottomNavProps {
  /** Tabs to show (see `bottomNavEntries`), at most four. */
  entries: MenuEntry[];
  /** Path of the entry to highlight. */
  activePath: string | undefined;
}

/**
 * Phone bottom tab bar: the four most used screens of the role, each an icon
 * above its short label. The full menu stays in the drawer.
 *
 * @remarks
 * The active tab is violet with a bold label and `aria-current="page"`. The
 * bar leaves room for the phone's home indicator (`safe-area-inset-bottom`).
 *
 * @param props - Tab bar properties.
 */
export function BottomNav({ entries, activePath }: BottomNavProps) {
  return (
    <nav className={styles.bar} aria-label={messages.shell.quickNavigation}>
      <ul className={styles.list}>
        {entries.map((entry) => {
          const Icon = entry.icon;
          const isActive = entry.path === activePath;
          return (
            <li key={entry.path}>
              <Link
                to={entry.path}
                className={isActive ? `${styles.tab} ${styles.active}` : styles.tab}
                aria-current={isActive ? 'page' : undefined}
              >
                <Icon size={22} aria-hidden="true" />
                {entry.shortLabel}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
