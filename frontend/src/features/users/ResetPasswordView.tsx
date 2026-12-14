import { messages } from '../../shared/i18n/messages';
import { Alert } from '../../shared/components/feedback/Alert';
import { Button } from '../../shared/components/forms/Button';
import { TextField } from '../../shared/components/forms/TextField';
import type { ResetPasswordErrors, ResetPasswordValues } from './resetPasswordForm';
import styles from './ResetPasswordView.module.css';

const t = messages.users.resetPassword;

/** Props of `ResetPasswordView`. */
export interface ResetPasswordViewProps {
  /** Name of the account whose password changes. */
  name: string;
  /** Email of that account, to tell apart people with the same name. */
  email: string;
  /** Current values. */
  values: ResetPasswordValues;
  /** Field errors. */
  errors: ResetPasswordErrors;
  /** Server error, or `null`. */
  backendError: string | null;
  /** `true` while the password is being saved. */
  submitting: boolean;
  /** Called when a field changes. */
  onFieldChange: (field: keyof ResetPasswordValues, value: string) => void;
  /** Saves the new password. */
  onSubmit: () => void;
  /** Closes the dialog without saving. */
  onCancel: () => void;
}

/**
 * Form of the "Restablecer contraseña" dialog (presentational).
 *
 * @remarks
 * Shown inside a `Modal` that carries the title. A grey line says whose
 * password changes, like the edit dialog. There is no current password field:
 * the administrator does not know it, which is the point of a reset.
 *
 * @param props - Form properties.
 */
export function ResetPasswordView({
  name,
  email,
  values,
  errors,
  backendError,
  submitting,
  onFieldChange,
  onSubmit,
  onCancel,
}: ResetPasswordViewProps) {
  return (
    <>
      {backendError && <Alert>{backendError}</Alert>}

      <form
        className={styles.form}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
      >
        <p className={styles.account}>
          {name} · {email}
        </p>

        <TextField
          label={t.newPassword}
          type="password"
          autoComplete="new-password"
          value={values.newPassword}
          onChange={(event) => onFieldChange('newPassword', event.target.value)}
          error={errors.newPassword}
          required
        />
        <TextField
          label={t.repeatPassword}
          type="password"
          autoComplete="new-password"
          value={values.repeatPassword}
          onChange={(event) => onFieldChange('repeatPassword', event.target.value)}
          error={errors.repeatPassword}
          required
        />

        <div className={styles.actions}>
          <Button variant="secondary" type="button" onClick={onCancel}>
            {messages.common.cancel}
          </Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {t.save}
          </Button>
        </div>
      </form>
    </>
  );
}
