/**
 * Contenedor del formulario de creación de usuarios (E4-06).
 *
 * @remarks
 * Orquesta `useUserForm` (validación) y `createUser` of the users API (creación) con
 * `UserFormView` (presentación). Solo se usa para crear cuentas nuevas; la
 * edición simple se hace desde `UsersContainer`.
 *
 * It calls the API directly instead of `useUsers`: that hook loads the whole
 * list on mount, which disabled "Crear cuenta" for a moment every time the
 * dialog opened, and kept the server error (e.g. duplicate email) out of the form.
 */
import { useState } from 'react';
import { useUserForm } from './useUserForm';
import { getApiErrorMessage } from './api/apiErrorMessage';
import { getUsersApi } from './api/usersApiSelector';
import { UserFormView } from './UserFormView';
import type { CreateUserInput } from '../../shared/types/users';
import { messages } from '../../shared/i18n/messages';

/**
 * Contenedor del formulario de creación de usuarios.
 *
 * @remarks
 * Valida los datos antes de enviar al backend y muestra los errores del
 * backend (por ejemplo, correo duplicado) gracias a `setBackendError`.
 */
export function UserFormContainer({
  onCancel,
  onCreated,
}: {
  /** Manejador para cerrar el formulario. */
  onCancel: () => void;
  /** Called once the account exists, so the list can refresh. */
  onCreated: () => void;
}) {
  const [submitting, setSubmitting] = useState(false);
  const [values, setValues] = useState<CreateUserInput>({
    name: '',
    email: '',
    password: '',
    role: 'client',
  } as CreateUserInput);
  const { fieldErrors, backendError, setBackendError, validateCreate, clearErrors } = useUserForm();

  function handleFieldChange(field: keyof CreateUserInput, value: string) {
    setValues((prev: CreateUserInput) => {
      const next = { ...prev } as Record<string, unknown>;
      if (field === 'age' || field === 'idSite') {
        next[field] = value === '' ? undefined : Number(value);
      } else {
        next[field] = value;
      }
      return next as unknown as CreateUserInput;
    });
    setBackendError(null);
  }

  function handleRoleChange(value: string) {
    setValues((prev: CreateUserInput) => ({
      ...prev,
      role: value as CreateUserInput['role'],
    }));
    setBackendError(null);
  }

  async function handleSubmit() {
    clearErrors();
    if (!validateCreate(values)) {
      return;
    }

    setSubmitting(true);
    try {
      const result = await getUsersApi().createUser(values);
      if (result.ok) {
        setValues({
          name: '',
          email: '',
          password: '',
          role: 'client',
        } as CreateUserInput);
        onCreated();
      } else {
        setBackendError(getApiErrorMessage(result) ?? messages.users.errors.createFailed);
      }
    } catch {
      setBackendError(messages.users.errors.createFailed);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <UserFormView
      creating
      name={values.name}
      email={values.email}
      password={values.password}
      role={values.role}
      specialty={values.specialty ?? ''}
      age={String(values.age ?? '')}
      idSite={String(values.idSite ?? '')}
      fieldErrors={fieldErrors}
      backendError={backendError}
      submitting={submitting}
      onNameChange={(value) => void handleFieldChange('name', value)}
      onEmailChange={(value) => void handleFieldChange('email', value)}
      onPasswordChange={(value) => void handleFieldChange('password', value)}
      onRoleChange={handleRoleChange}
      onSpecialtyChange={(value) => void handleFieldChange('specialty', value)}
      onAgeChange={(value) => void handleFieldChange('age', value)}
      onIdSiteChange={(value) => void handleFieldChange('idSite', value)}
      onSubmit={handleSubmit}
      onCancel={onCancel}
    />
  );
}
