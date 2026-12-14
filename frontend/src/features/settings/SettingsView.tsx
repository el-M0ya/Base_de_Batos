import { messages } from '../../shared/i18n/messages';
import styles from './SettingsView.module.css';

/**
 * Configuración page (frontend_models/settings): title and subtitle over the
 * settings cards, in one column.
 *
 * @remarks
 * Presentational: `SettingsPage` gives it everything it shows.
 */
export function SettingsView() {
  return (
    <section className={styles.page}>
      <header>
        <h1 className={styles.title}>{messages.nav.settings}</h1>
        <p className={styles.subtitle}>{messages.settings.subtitle}</p>
      </header>
    </section>
  );
}
