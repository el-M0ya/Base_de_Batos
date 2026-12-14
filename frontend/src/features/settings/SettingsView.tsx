import { messages } from '../../shared/i18n/messages';
import type { TextSize } from '../../shared/preferences/preferences';
import type { AuthenticatedUser } from '../../shared/types/roles';
import { AboutSection } from './AboutSection';
import { AccessibilitySection } from './AccessibilitySection';
import { AccountSection } from './AccountSection';
import styles from './SettingsView.module.css';

/** Props of the Configuración page view. */
export interface SettingsViewProps {
  /** Signed-in user, shown read only in "Mi cuenta". */
  user: AuthenticatedUser;
  /** Text size saved in this browser. */
  textSize: TextSize;
  /** Called with the new text size. */
  onTextSizeChange: (textSize: TextSize) => void;
  /** App version, for "Acerca de". */
  version: string;
  /** Whether the app runs on demo data, for "Acerca de". */
  isDemo: boolean;
  /** Phone layout (full-width controls under their labels). */
  isPhone: boolean;
}

/**
 * Configuración page (frontend_models/settings): title and subtitle over the
 * settings cards, in one column.
 *
 * @remarks
 * Presentational: `SettingsPage` gives it everything it shows. Phones get the
 * same cards; only some rows stack their control under the label.
 *
 * @param props - View properties.
 */
export function SettingsView({
  user,
  textSize,
  onTextSizeChange,
  version,
  isDemo,
  isPhone,
}: SettingsViewProps) {
  return (
    <section className={styles.page}>
      <header>
        <h1 className={styles.title}>{messages.nav.settings}</h1>
        <p className={styles.subtitle}>{messages.settings.subtitle}</p>
      </header>
      <AccountSection user={user} />
      <AccessibilitySection
        textSize={textSize}
        onTextSizeChange={onTextSizeChange}
        isPhone={isPhone}
      />
      <AboutSection version={version} isDemo={isDemo} />
    </section>
  );
}
