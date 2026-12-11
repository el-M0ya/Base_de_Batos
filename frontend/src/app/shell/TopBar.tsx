import { ChevronRight } from 'lucide-react';
import { messages } from '../../shared/i18n/messages';
import type { Breadcrumb } from './menu';
import styles from './TopBar.module.css';

/** Props of the desktop top bar. */
export interface TopBarProps {
  /** Group and page of the current route; nothing is shown when missing (404). */
  breadcrumb: Breadcrumb | undefined;
}

/**
 * Desktop top bar over the content: the breadcrumb "Grupo › Página".
 *
 * @remarks
 * Its right side will hold the notifications and settings buttons once they
 * are designed. The breadcrumb is a labelled `nav` with an ordered list, the
 * usual accessible pattern; the current page carries `aria-current="page"`.
 *
 * @param props - Top bar properties.
 */
export function TopBar({ breadcrumb }: TopBarProps) {
  return (
    <header className={styles.topBar}>
      {breadcrumb && (
        <nav aria-label={messages.shell.breadcrumb}>
          <ol className={styles.breadcrumb}>
            <li>{breadcrumb.group}</li>
            <li className={styles.separator} aria-hidden="true">
              <ChevronRight size={14} />
            </li>
            <li className={styles.page} aria-current="page">
              {breadcrumb.page}
            </li>
          </ol>
        </nav>
      )}
    </header>
  );
}
