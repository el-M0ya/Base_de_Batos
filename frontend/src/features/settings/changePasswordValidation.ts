/**
 * Pure logic of the change password form: its values and the checks made
 * before anything is sent. No React here, so it is tested on its own.
 */
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '../../shared/auth/passwordRules';
import { messages } from '../../shared/i18n/messages';

const t = messages.settings.changePassword.errors;

/** Values of the three password fields. */
export interface ChangePasswordValues {
  /** "Contraseña actual". */
  currentPassword: string;
  /** "Nueva contraseña". */
  newPassword: string;
  /** "Repetir nueva contraseña". */
  repeatPassword: string;
}

/** Error message per field; a missing field has no error. */
export type ChangePasswordErrors = Partial<Record<keyof ChangePasswordValues, string>>;

/** Empty form, as the dialog opens. */
export const EMPTY_CHANGE_PASSWORD_VALUES: ChangePasswordValues = {
  currentPassword: '',
  newPassword: '',
  repeatPassword: '',
};

/**
 * Checks the form before sending it.
 *
 * @remarks
 * The same rules as the backend: every field filled, a new password of 8 to
 * 256 characters that differs from the current one, and typed twice the same.
 * Passwords are never trimmed: spaces are valid characters.
 *
 * @param values - Current field values.
 * @returns The errors per field; empty when the form can be sent.
 */
export function validateChangePassword(values: ChangePasswordValues): ChangePasswordErrors {
  const errors: ChangePasswordErrors = {};

  if (values.currentPassword === '') errors.currentPassword = t.currentRequired;

  if (values.newPassword === '') errors.newPassword = t.newRequired;
  else if (values.newPassword.length < PASSWORD_MIN_LENGTH) errors.newPassword = t.tooShort;
  else if (values.newPassword.length > PASSWORD_MAX_LENGTH) errors.newPassword = t.tooLong;
  else if (values.newPassword === values.currentPassword) errors.newPassword = t.sameAsCurrent;

  if (values.repeatPassword === '') errors.repeatPassword = t.repeatRequired;
  else if (values.repeatPassword !== values.newPassword) errors.repeatPassword = t.mismatch;

  return errors;
}

/**
 * Tells whether a set of errors lets the form be sent.
 *
 * @param errors - Result of {@link validateChangePassword}.
 */
export function hasChangePasswordErrors(errors: ChangePasswordErrors): boolean {
  return Object.keys(errors).length > 0;
}
