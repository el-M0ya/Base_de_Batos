import { messages } from '../../shared/i18n/messages';
import type { Language, TextSize } from '../../shared/preferences/preferences';
import type { AuthenticatedUser } from '../../shared/types/roles';
import { AboutSection } from './AboutSection';
import { AccessibilitySection } from './AccessibilitySection';
import { AccountSection } from './AccountSection';
import type { ChangePasswordInput } from './api/useChangePassword';
import { ChangePasswordDialog } from './ChangePasswordDialog';
import { LanguageSection } from './LanguageSection';
import { SecuritySection } from './SecuritySection';
import styles from './SettingsView.module.css';

/** State and actions of the password change, owned by `SettingsPage`. */
export interface PasswordChangeProps {
  /** Whether the "Cambiar contraseña" dialog is open. */
  isDialogOpen: boolean;
  /** Whether the change is being saved. */
  isSaving: boolean;
  /** Message of the last server error, if any. */
  error: string | null;
  /** Whether the password was just changed (success message). */
  isChanged: boolean;
  /** Opens the dialog. */
  onOpen: () => void;
  /** Closes the dialog. */
  onClose: () => void;
  /** Sends the new password. */
  onSubmit: (input: ChangePasswordInput) => void;
  /** Hides the success message. */
  onDismissChanged: () => void;
}

/** Props of the Configuración page view. */
export interface SettingsViewProps {
  /** Signed-in user, shown read only in "Mi cuenta". */
  user: AuthenticatedUser;
  /** Password change state and actions, for "Seguridad". */
  password: PasswordChangeProps;
  /** Interface language saved in this browser. */
  language: Language;
  /** Called with the new language. */
  onLanguageChange: (language: Language) => void;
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
 * settings cards, in one column, plus the "Cambiar contraseña" dialog.
 *
 * @remarks
 * Presentational: `SettingsPage` gives it everything it shows. Phones get the
 * same cards; only some rows stack their control under the label.
 *
 * @param props - View properties.
 */
export function SettingsView({
  user,
  password,
  language,
  onLanguageChange,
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
      <SecuritySection
        onChangePassword={password.onOpen}
        isPasswordChanged={password.isChanged}
        onDismissPasswordChanged={password.onDismissChanged}
        isPhone={isPhone}
      />
      <LanguageSection language={language} onLanguageChange={onLanguageChange} isPhone={isPhone} />
      <AccessibilitySection
        textSize={textSize}
        onTextSizeChange={onTextSizeChange}
        isPhone={isPhone}
      />
      <AboutSection version={version} isDemo={isDemo} />
      <ChangePasswordDialog
        isOpen={password.isDialogOpen}
        isSaving={password.isSaving}
        serverError={password.error}
        onSubmit={password.onSubmit}
        onClose={password.onClose}
      />
    </section>
  );
}
