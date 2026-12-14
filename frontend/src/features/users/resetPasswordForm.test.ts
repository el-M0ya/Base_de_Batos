import { describe, expect, it } from 'vitest';
import { passwordLengthError, validateResetPassword } from './resetPasswordForm';

describe('passwordLengthError', () => {
  it('asks for a password of 8 to 256 characters', () => {
    expect(passwordLengthError('')).toBe('Escribe una contraseña.');
    expect(passwordLengthError('1234567')).toBe('Usa al menos 8 caracteres.');
    expect(passwordLengthError('12345678')).toBeUndefined();
    expect(passwordLengthError('a'.repeat(256))).toBeUndefined();
    expect(passwordLengthError('a'.repeat(257))).toBe('Usa como máximo 256 caracteres.');
  });
});

describe('validateResetPassword', () => {
  it('accepts a valid password typed twice', () => {
    expect(
      validateResetPassword({
        newPassword: 'nueva-clave-2026',
        repeatPassword: 'nueva-clave-2026',
      }),
    ).toEqual({});
  });

  it('asks to repeat the password and catches a mismatch', () => {
    expect(validateResetPassword({ newPassword: 'nueva-clave-2026', repeatPassword: '' })).toEqual({
      repeatPassword: 'Repite la nueva contraseña.',
    });
    expect(
      validateResetPassword({
        newPassword: 'nueva-clave-2026',
        repeatPassword: 'nueva-clave-2027',
      }),
    ).toEqual({ repeatPassword: 'Las contraseñas no coinciden.' });
  });

  it('reports a short password even when both fields match', () => {
    expect(validateResetPassword({ newPassword: 'corta', repeatPassword: 'corta' })).toEqual({
      newPassword: 'Usa al menos 8 caracteres.',
    });
  });
});
