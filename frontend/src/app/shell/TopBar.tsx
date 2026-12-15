import { ChevronRight, Settings } from 'lucide-react';
import { Link } from 'react-router-dom';
import { messages } from '../../shared/i18n/messages';
import { SETTINGS_PATH } from '../routes';
import type { Breadcrumb } from './menu';
import styles from './TopBar.module.css';

/** Props of the desktop top bar. */
export interface TopBarProps {
  /** Group and page of the current route; nothing is shown when missing (404). */
  breadcrumb: Breadcrumb | undefined;
  /** Whether the Configuración page is open (highlights the gear). */
  isSettingsActive: boolean;
}

/**
 * Desktop top bar over the content: the breadcrumb "Grupo › Página" on the
 * left and the settings gear on the right.
 *
 * @remarks
 * The breadcrumb is a labelled `nav` with an ordered list, the usual
 * accessible pattern; the current page carries `aria-current="page"`. Pages
 * outside the menu (Configuración) show only their name.
 *
 * The gear is a link to `/settings`, icon-only, so its name comes from
 * `aria-label`; on that page it is highlighted and marked as the current page.
 * The notifications bell will go before it, in the same actions area.
 *
 * @param props - Top bar properties.
 */
export function TopBar({ breadcrumb, isSettingsActive }: TopBarProps) {
  return (
    <header className={styles.topBar}>
      {breadcrumb && (
        <nav aria-label={messages.shell.breadcrumb}>
          <ol className={styles.breadcrumb}>
            {breadcrumb.group !== undefined && (
              <>
                <li>{breadcrumb.group}</li>
                <li className={styles.separator} aria-hidden="true">
                  <ChevronRight size={14} />
                </li>
              </>
            )}
            <li className={styles.page} aria-current="page">
              {breadcrumb.page}
            </li>
          </ol>
        </nav>
      )}
      <div className={styles.actions}>
        <Link
          to={SETTINGS_PATH}
          className={isSettingsActive ? `${styles.iconLink} ${styles.active}` : styles.iconLink}
          aria-label={messages.nav.settings}
          title={messages.nav.settings}
          aria-current={isSettingsActive ? 'page' : undefined}
        >
          <Settings size={20} aria-hidden="true" />
        </Link>
      </div>
    </header>
  );
}
