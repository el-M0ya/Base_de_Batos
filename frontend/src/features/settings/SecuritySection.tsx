import { Alert } from '../../shared/components/feedback/Alert';
import { Button } from '../../shared/components/forms/Button';
import { messages } from '../../shared/i18n/messages';
import { SettingsCard } from './SettingsCard';
import { SettingsRow } from './SettingsRow';
import styles from './SecuritySection.module.css';

const t = messages.settings.security;

/** Props of the "Seguridad" card. */
export interface SecuritySectionProps {
  /** Opens the "Cambiar contraseña" dialog. */
  onChangePassword: () => void;
  /** Whether the password was just changed (shows the success message). */
  isPasswordChanged: boolean;
  /** Hides the success message. */
  onDismissPasswordChanged: () => void;
  /** Phone layout: full-width button under the label. */
  isPhone: boolean;
}

/**
 * "Seguridad": the password row and its "Cambiar contraseña" button.
 *
 * @remarks
 * After a change, a success message stays under the row until dismissed;
 * it is a `status`, so screen readers read it without interrupting.
 *
 * @param props - Card properties.
 */
export function SecuritySection({
  onChangePassword,
  isPasswordChanged,
  onDismissPasswordChanged,
  isPhone,
}: SecuritySectionProps) {
  return (
    <SettingsCard title={t.title}>
      <SettingsRow label={t.password} description={t.passwordRule} stacked={isPhone}>
        <Button
          variant="secondary"
          onClick={onChangePassword}
          fullWidth={isPhone}
          aria-haspopup="dialog"
        >
          {t.changePassword}
        </Button>
      </SettingsRow>
      {isPasswordChanged && (
        <div className={styles.feedback}>
          <Alert variant="success" onDismiss={onDismissPasswordChanged}>
            {t.passwordChanged}
          </Alert>
        </div>
      )}
    </SettingsCard>
  );
}
