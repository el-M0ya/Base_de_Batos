import { useState } from 'react';
import { messages } from '../../shared/i18n/messages';
import type { UserAccount } from '../../shared/types/users';
import { getApiErrorMessage } from './api/apiErrorMessage';
import { getUsersApi } from './api/usersApiSelector';
import {
  EMPTY_RESET_PASSWORD_VALUES,
  validateResetPassword,
  type ResetPasswordErrors,
  type ResetPasswordValues,
} from './resetPasswordForm';
import { ResetPasswordView } from './ResetPasswordView';

/** Props of `ResetPasswordContainer`. */
export interface ResetPasswordContainerProps {
  /** Account whose password changes. */
  account: UserAccount;
  /** Closes the dialog without saving. */
  onCancel: () => void;
  /** Called once the new password is saved. */
  onSaved: () => void;
}

/**
 * Container of the "Restablecer contraseña" dialog.
 *
 * @remarks
 * Validates with `resetPasswordForm.ts` and sends only the password through
 * `PATCH /users/{id}` (administrators only). Server errors stay in the dialog.
 *
 * @param props - Container properties.
 */
export function ResetPasswordContainer({
  account,
  onCancel,
  onSaved,
}: ResetPasswordContainerProps) {
  const [values, setValues] = useState<ResetPasswordValues>(EMPTY_RESET_PASSWORD_VALUES);
  const [errors, setErrors] = useState<ResetPasswordErrors>({});
  const [backendError, setBackendError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function handleFieldChange(field: keyof ResetPasswordValues, value: string) {
    setValues((prev) => ({ ...prev, [field]: value }));
    setBackendError(null);
  }

  async function handleSubmit() {
    const found = validateResetPassword(values);
    setErrors(found);
    setBackendError(null);
    if (Object.keys(found).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      const result = await getUsersApi().updateUser(account.id, { password: values.newPassword });
      if (result.ok) {
        onSaved();
      } else {
        setBackendError(getApiErrorMessage(result) ?? messages.users.resetPassword.failed);
      }
    } catch {
      setBackendError(messages.users.resetPassword.failed);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ResetPasswordView
      name={account.name}
      email={account.email}
      values={values}
      errors={errors}
      backendError={backendError}
      submitting={submitting}
      onFieldChange={handleFieldChange}
      onSubmit={() => void handleSubmit()}
      onCancel={onCancel}
    />
  );
}
