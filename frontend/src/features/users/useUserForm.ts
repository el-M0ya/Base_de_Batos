/**
 * Hook de validación para el formulario de usuario (E4-06).
 *
 * @remarks
 * Contiene las reglas de validación del lado del cliente antes de enviar al
 * backend: correo obligatorio y con formato válido, contraseña obligatoria al
 * crear, edad positiva para clientes, y sede obligatoria para clientes. Los
 * errores del backend (por ejemplo, correo duplicado) se inyectan desde el
 * contenedor mediante `setBackendError`.
 */
import { useState, useCallback } from 'react';
import {
  USER_NAME_MAX_LENGTH,
  type CreateUserInput,
  type UpdateUserInput,
  type UserFormFieldErrors,
} from '../../shared/types/users';
import { messages } from '../../shared/i18n/messages';

const v = messages.users.validation;

/**
 * Valor devuelto por `useUserForm`.
 */
export interface UseUserFormReturn {
  /** Errores de campo actuales. */
  fieldErrors: UserFormFieldErrors;
  /** Error de backend (por ejemplo, correo duplicado) o `null`. */
  backendError: string | null;
  /** Establece un error de backend (invocado desde el contenedor). */
  setBackendError: (message: string | null) => void;
  /** Limpia el error de backend. */
  clearBackendError: () => void;
  /** Valida los datos de creación. Devuelve `true` si son válidos. */
  validateCreate: (input: CreateUserInput) => boolean;
  /** Valida los datos de actualización. Devuelve `true` si son válidos. */
  validateUpdate: (input: UpdateUserInput) => boolean;
  /** Limpia todos los errores. */
  clearErrors: () => void;
}

/* ------------------------------------------------------------------ */
/* Constantes de validación                                           */
/* ------------------------------------------------------------------ */

/** Patrón simple de correo: algo@algo.algo. */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Hook de validación para el formulario de usuario.
 *
 * @returns Estado de errores y funciones de validación.
 */
export function useUserForm(): UseUserFormReturn {
  const [fieldErrors, setFieldErrors] = useState<UserFormFieldErrors>({});
  const [backendError, setBackendError] = useState<string | null>(null);

  const clearBackendError = useCallback(() => {
    setBackendError(null);
  }, []);

  const clearErrors = useCallback(() => {
    setFieldErrors({});
    setBackendError(null);
  }, []);

  /**
   * Valida los datos de creación de una cuenta.
   *
   * @remarks
   * Requiere nombre no vacío (máx. 150 caracteres), correo con formato válido, contraseña no vacía, rol válido, y
   * para clientes: edad positiva e identificador de sede.
   */
  const validateCreate = useCallback((input: CreateUserInput): boolean => {
    const errors: UserFormFieldErrors = {};

    const name = input.name.trim();
    if (name === '') {
      errors.name = v.nameRequired;
    } else if (name.length > USER_NAME_MAX_LENGTH) {
      errors.name = v.nameTooLong(USER_NAME_MAX_LENGTH);
    }

    const email = input.email.trim();
    if (email === '') {
      errors.email = v.emailRequired;
    } else if (!EMAIL_PATTERN.test(email)) {
      errors.email = v.emailInvalid;
    }

    if (input.password === '') {
      errors.password = v.passwordRequired;
    }

    if (!['administrator', 'trainer', 'client'].includes(input.role)) {
      errors.role = v.roleInvalid;
    }

    if (input.role === 'client') {
      if (!input.age || input.age <= 0) {
        errors.age = v.ageInvalid;
      }
      if (!input.idSite || input.idSite <= 0) {
        errors.idSite = v.siteRequired;
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }, []);

  /**
   * Valida los datos de actualización de una cuenta.
   *
   * @remarks
   * Al menos un campo debe estar presente. Si se incluye edad o sede (cliente),
   * deben ser válidos.
   */
  const validateUpdate = useCallback((input: UpdateUserInput): boolean => {
    const errors: UserFormFieldErrors = {};

    const hasAnyField =
      input.name !== undefined ||
      input.status !== undefined ||
      input.trainerProfile !== undefined ||
      input.clientProfile !== undefined;

    if (!hasAnyField) {
      errors.role = v.noChanges;
    }

    if (input.clientProfile !== undefined && input.clientProfile.age <= 0) {
      errors.age = v.agePositive;
    }
    if (input.clientProfile !== undefined && input.clientProfile.idSite <= 0) {
      errors.idSite = v.siteInvalid;
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }, []);

  return {
    fieldErrors,
    backendError,
    setBackendError,
    clearBackendError,
    validateCreate,
    validateUpdate,
    clearErrors,
  };
}
