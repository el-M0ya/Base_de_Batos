import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../shared/api/apiError';
import { messages } from '../../../shared/i18n/messages';
import { changePasswordErrorMessage } from './changePasswordErrorMessage';

const t = messages.settings.changePassword.errors;

describe('changePasswordErrorMessage', () => {
  it.each([
    [
      'a wrong current password',
      new ApiError(400, 'x', 'INVALID_CURRENT_PASSWORD'),
      t.wrongCurrent,
    ],
    ['an invalid new password', new ApiError(422, 'x', 'INVALID_INPUT'), t.invalidNew],
  ])('explains %s from its error code', (_case, error, message) => {
    expect(changePasswordErrorMessage(error)).toBe(message);
  });

  it('lets the code win over the status', () => {
    expect(changePasswordErrorMessage(new ApiError(422, 'x', 'INVALID_CURRENT_PASSWORD'))).toBe(
      t.wrongCurrent,
    );
  });

  it.each([
    [400, t.wrongCurrent],
    [422, t.invalidNew],
    [404, t.unavailable],
    [405, t.unavailable],
    [500, t.failed],
  ])('falls back to the HTTP status %i without a code', (status, message) => {
    expect(changePasswordErrorMessage(new ApiError(status, 'x'))).toBe(message);
  });

  it('reports network errors', () => {
    expect(changePasswordErrorMessage(new ApiError(0, 'x'))).toBe(messages.common.networkError);
  });

  it('never shows technical details of an unexpected error', () => {
    expect(changePasswordErrorMessage(new Error('TypeError: boom'))).toBe(t.failed);
  });
});
