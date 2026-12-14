import { useState, type FormEvent } from 'react';
import { Alert } from '../../shared/components/feedback/Alert';
import { Button } from '../../shared/components/forms/Button';
import { TextField } from '../../shared/components/forms/TextField';
import { messages } from '../../shared/i18n/messages';
import type { ChangePasswordInput } from './api/useChangePassword';
import {
  EMPTY_CHANGE_PASSWORD_VALUES,
  hasChangePasswordErrors,
  validateChangePassword,
  type ChangePasswordValues,
} from './changePasswordValidation';
import styles from './ChangePasswordForm.module.css';

const t = messages.settings.changePassword;

/** Props of the change password form. */
export interface ChangePasswordFormProps {
  /** Whether the change is being saved (disables the buttons). */
  isSaving: boolean;
  /** Message of the last server error, if any. */
  serverError: string | null;
  /** Called with both passwords once the form is valid. */
  onSubmit: (input: ChangePasswordInput) => void;
  /** Closes the dialog without saving. */
  onCancel: () => void;
}

/**
 * The three password fields of "Cambiar contraseña", with their checks.
 *
 * @remarks
 * Keeps the typed values itself (like `SiteForm`); it lives inside the
 * `Modal`, which only renders it while open, so it starts empty every time.
 * Errors show after the first "Guardar" and then follow the typing. Each field
 * has the shared show/hide button of `TextField` (`aria-pressed`).
 *
 * @param props - Form properties.
 */
export function ChangePasswordForm({
  isSaving,
  serverError,
  onSubmit,
  onCancel,
}: ChangePasswordFormProps) {
  const [values, setValues] = useState<ChangePasswordValues>(EMPTY_CHANGE_PASSWORD_VALUES);
  const [hasTriedSubmit, setHasTriedSubmit] = useState(false);
  const errors = hasTriedSubmit ? validateChangePassword(values) : {};

  /** Updates one field. */
  function setField(field: keyof ChangePasswordValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  /** Sends the passwords when the checks pass; otherwise shows the errors. */
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setHasTriedSubmit(true);
    if (hasChangePasswordErrors(validateChangePassword(values))) return;
    onSubmit({ currentPassword: values.currentPassword, newPassword: values.newPassword });
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      {serverError !== null && <Alert>{serverError}</Alert>}
      <TextField
        label={t.currentPassword}
        type="password"
        autoComplete="current-password"
        value={values.currentPassword}
        onChange={(event) => setField('currentPassword', event.target.value)}
        error={errors.currentPassword}
      />
      <TextField
        label={t.newPassword}
        type="password"
        autoComplete="new-password"
        value={values.newPassword}
        onChange={(event) => setField('newPassword', event.target.value)}
        hint={messages.settings.security.passwordRule}
        error={errors.newPassword}
      />
      <TextField
        label={t.repeatPassword}
        type="password"
        autoComplete="new-password"
        value={values.repeatPassword}
        onChange={(event) => setField('repeatPassword', event.target.value)}
        error={errors.repeatPassword}
      />
      <div className={styles.actions}>
        <Button variant="ghost" onClick={onCancel} disabled={isSaving}>
          {t.cancel}
        </Button>
        <Button type="submit" isLoading={isSaving}>
          {t.save}
        </Button>
      </div>
    </form>
  );
}
