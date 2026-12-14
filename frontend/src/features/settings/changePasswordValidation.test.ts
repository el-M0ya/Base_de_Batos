import { describe, expect, it } from 'vitest';
import {
  EMPTY_CHANGE_PASSWORD_VALUES,
  hasChangePasswordErrors,
  validateChangePassword,
  type ChangePasswordValues,
} from './changePasswordValidation';

function valuesWith(changes: Partial<ChangePasswordValues>): ChangePasswordValues {
  return {
    currentPassword: 'actual-123',
    newPassword: 'nueva-456',
    repeatPassword: 'nueva-456',
    ...changes,
  };
}

describe('validateChangePassword', () => {
  it('accepts a complete, valid form', () => {
    const errors = validateChangePassword(valuesWith({}));

    expect(errors).toEqual({});
    expect(hasChangePasswordErrors(errors)).toBe(false);
  });

  it('asks for every field of an empty form', () => {
    const errors = validateChangePassword(EMPTY_CHANGE_PASSWORD_VALUES);

    expect(errors).toEqual({
      currentPassword: 'Introduce tu contraseña actual.',
      newPassword: 'Introduce la nueva contraseña.',
      repeatPassword: 'Repite la nueva contraseña.',
    });
    expect(hasChangePasswordErrors(errors)).toBe(true);
  });

  it.each([
    ['7 characters', 'x'.repeat(7), 'Usa al menos 8 caracteres.'],
    ['257 characters', 'x'.repeat(257), 'Usa como máximo 256 caracteres.'],
    ['the current password', 'actual-123', 'La nueva contraseña debe ser distinta de la actual.'],
  ])('rejects a new password of %s', (_case, newPassword, message) => {
    const errors = validateChangePassword(valuesWith({ newPassword, repeatPassword: newPassword }));

    expect(errors.newPassword).toBe(message);
  });

  it('accepts exactly 8 and exactly 256 characters', () => {
    for (const length of [8, 256]) {
      const newPassword = 'x'.repeat(length);
      expect(
        validateChangePassword(valuesWith({ newPassword, repeatPassword: newPassword })),
      ).toEqual({});
    }
  });

  it('says when the repeated password does not match', () => {
    const errors = validateChangePassword(valuesWith({ repeatPassword: 'otra-cosa' }));

    expect(errors).toEqual({ repeatPassword: 'Las contraseñas no coinciden.' });
  });

  it('never trims: spaces count as characters', () => {
    const errors = validateChangePassword(
      valuesWith({ newPassword: '   ab   ', repeatPassword: '   ab   ' }),
    );

    expect(errors).toEqual({});
  });
});
