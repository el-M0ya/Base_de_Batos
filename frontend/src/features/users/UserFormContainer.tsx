/**
 * Container of the user form: creates an account or edits one (E4-06).
 *
 * @remarks
 * Owns the form values, validates them with the pure helpers of `userForm.ts`
 * and calls the users API; `UserFormView` only renders.
 *
 * It calls the API directly instead of `useUsers`: that hook loads the whole
 * list on mount, which disabled the main button for a moment every time the
 * dialog opened, and kept the server error (e.g. duplicate email) out of the form.
 */
import { useState } from 'react';
import { getApiErrorMessage } from './api/apiErrorMessage';
import { getUsersApi } from './api/usersApiSelector';
import { useSites } from '../../shared/hooks/useSites';
import { UserFormView } from './UserFormView';
import {
  emptyUserForm,
  hasErrors,
  siteOptions,
  toCreateInput,
  toUpdateInput,
  userFormValuesFrom,
  validateUserForm,
  type UserFormValues,
} from './userForm';
import type { UserAccount, UserFormFieldErrors } from '../../shared/types/users';
import { messages } from '../../shared/i18n/messages';

/** Props of `UserFormContainer`. */
export interface UserFormContainerProps {
  /** Account to edit; without it the form creates a new account. */
  account?: UserAccount | undefined;
  /** Closes the form without saving. */
  onCancel: () => void;
  /** Called once the account is saved, so the list can refresh. */
  onSaved: () => void;
}

/**
 * Container of the user form.
 *
 * @remarks
 * Editing sends only what changed (`toUpdateInput`); when nothing changed the
 * form just closes. Server errors stay inside the form so the administrator
 * can fix the data.
 */
export function UserFormContainer({ account, onCancel, onSaved }: UserFormContainerProps) {
  const mode = account === undefined ? 'create' : 'edit';
  const [values, setValues] = useState<UserFormValues>(() =>
    account === undefined ? emptyUserForm() : userFormValuesFrom(account),
  );
  const [fieldErrors, setFieldErrors] = useState<UserFormFieldErrors>({});
  const [backendError, setBackendError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  // Shared with Sedes (same query key), so a site created there shows up here.
  const sitesQuery = useSites();

  function handleFieldChange(field: keyof UserFormValues, value: string) {
    setValues((prev) => ({ ...prev, [field]: value }));
    setBackendError(null);
  }

  /** Creates or updates the account; returns the error text, or `null` on success. */
  async function save(): Promise<string | null> {
    if (account === undefined) {
      const result = await getUsersApi().createUser(toCreateInput(values));
      return result.ok ? null : (getApiErrorMessage(result) ?? messages.users.errors.createFailed);
    }
    const result = await getUsersApi().updateUser(account.id, toUpdateInput(values, account));
    return result.ok ? null : (getApiErrorMessage(result) ?? messages.users.errors.updateFailed);
  }

  async function handleSubmit() {
    const errors = validateUserForm(values, mode);
    setFieldErrors(errors);
    setBackendError(null);
    if (hasErrors(errors)) {
      return;
    }
    if (account !== undefined && Object.keys(toUpdateInput(values, account)).length === 0) {
      onCancel();
      return;
    }

    setSubmitting(true);
    try {
      const error = await save();
      if (error === null) {
        onSaved();
      } else {
        setBackendError(error);
      }
    } catch {
      setBackendError(
        mode === 'create' ? messages.users.errors.createFailed : messages.users.errors.updateFailed,
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <UserFormView
      mode={mode}
      values={values}
      sites={{
        options: siteOptions(sitesQuery.data ?? [], values.idSite),
        loading: sitesQuery.isLoading,
        failed: sitesQuery.isError,
      }}
      fieldErrors={fieldErrors}
      backendError={backendError}
      submitting={submitting}
      onFieldChange={handleFieldChange}
      onSubmit={() => void handleSubmit()}
      onCancel={onCancel}
    />
  );
}
