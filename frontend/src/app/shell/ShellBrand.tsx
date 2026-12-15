import { Zap } from 'lucide-react';
import { messages } from '../../shared/i18n/messages';
import styles from './ShellBrand.module.css';

/**
 * FORJA logo of the app shell: a filled violet bolt and the brand name.
 *
 * @remarks
 * Shared by the desktop sidebar and the phone top bar and drawer, so the
 * brand looks the same everywhere.
 */
export function ShellBrand() {
  return (
    <span className={styles.brand}>
      <Zap className={styles.icon} size={22} fill="currentColor" aria-hidden="true" />
      {messages.shell.brand}
    </span>
  );
}
