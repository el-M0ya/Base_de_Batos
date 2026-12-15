import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '../../shared/auth/passwordRules';
import { messages } from '../../shared/i18n/messages';

const v = messages.users.validation;

/** What the administrator typed in the "Restablecer contraseña" dialog. */
export interface ResetPasswordValues {
  /** New password. */
  newPassword: string;
  /** The same password again, to catch typos. */
  repeatPassword: string;
}

/** Field errors of the dialog. */
export type ResetPasswordErrors = Partial<Record<keyof ResetPasswordValues, string>>;

/** Values of the dialog when it opens. */
export const EMPTY_RESET_PASSWORD_VALUES: ResetPasswordValues = {
  newPassword: '',
  repeatPassword: '',
};

/**
 * Checks a password against the shared length rules (8 to 256 characters).
 *
 * @remarks
 * `PATCH /users/{id}` only requires a non-empty password, but the account
 * form and the reset dialog use the same rules as "Cambiar contraseña" in
 * Configuración, so every password in the app follows one policy.
 *
 * @param password - Password as typed (spaces count).
 * @returns The error text, or `undefined` when it is valid.
 */
export function passwordLengthError(password: string): string | undefined {
  if (password === '') return v.passwordRequired;
  if (password.length < PASSWORD_MIN_LENGTH) return v.passwordTooShort(PASSWORD_MIN_LENGTH);
  if (password.length > PASSWORD_MAX_LENGTH) return v.passwordTooLong(PASSWORD_MAX_LENGTH);
  return undefined;
}

/**
 * Validates the reset dialog: a valid new password, typed twice the same way.
 *
 * @param values - Dialog values.
 * @returns The field errors; empty when the dialog can be sent.
 */
export function validateResetPassword(values: ResetPasswordValues): ResetPasswordErrors {
  const errors: ResetPasswordErrors = {};

  const passwordError = passwordLengthError(values.newPassword);
  if (passwordError !== undefined) errors.newPassword = passwordError;

  if (values.repeatPassword === '') errors.repeatPassword = v.repeatPasswordRequired;
  else if (values.repeatPassword !== values.newPassword) errors.repeatPassword = v.passwordMismatch;

  return errors;
}
