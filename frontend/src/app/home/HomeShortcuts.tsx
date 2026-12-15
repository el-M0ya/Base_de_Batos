import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { messages } from '../../shared/i18n/messages';
import type { HomeShortcut } from './shortcutsForRole';
import styles from './HomeShortcuts.module.css';

/** Props of the quick links row. */
export interface HomeShortcutsProps {
  shortcuts: readonly HomeShortcut[];
}

/**
 * Row of quick links under the home hero: tinted icon, title, one line of
 * description and an arrow. Renders nothing without links.
 *
 * @param props - Links to show.
 */
export function HomeShortcuts({ shortcuts }: HomeShortcutsProps) {
  if (shortcuts.length === 0) return null;

  return (
    <nav aria-label={messages.dashboard.shortcuts.label}>
      <ul className={styles.list}>
        {shortcuts.map(({ to, title, description, icon: Icon }) => (
          <li key={to}>
            <Link to={to} className={styles.link}>
              <span className={styles.icon} aria-hidden="true">
                <Icon size={18} />
              </span>
              <span className={styles.text}>
                <span className={styles.title}>{title}</span>
                <span className={styles.description}>{description}</span>
              </span>
              <ArrowRight className={styles.arrow} size={18} aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
