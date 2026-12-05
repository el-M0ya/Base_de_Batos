import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../shared/api/apiError';
import { messages } from '../../../shared/i18n/messages';
import { programAccessErrorMessage } from './programAccessErrorMessage';

const t = messages.programAccess.errors;

describe('programAccessErrorMessage', () => {
  it.each([
    ['DUPLICATE', 'createAuthorization', t.duplicateAuthorization],
    ['DUPLICATE', 'createEnrollment', t.duplicateEnrollment],
    ['REFERENCE_NOT_FOUND', 'createAuthorization', t.authorizationReferenceNotFound],
    ['REFERENCE_NOT_FOUND', 'createEnrollment', t.enrollmentReferenceNotFound],
    ['INVALID_DATE', 'createEnrollment', t.invalidDate],
    ['INVALID_DATE_RANGE', 'updateAuthorization', t.invalidDateRange],
    ['AUTHORIZATION_NOT_FOUND', 'deleteAuthorization', t.authorizationNotFound],
  ] as const)('uses the code %s during %s first', (code, action, expected) => {
    expect(programAccessErrorMessage(new ApiError(400, 'x', code), action)).toBe(expected);
  });

  it.each([
    [403, 'createEnrollment', t.forbidden],
    [404, 'createEnrollment', t.enrollmentReferenceNotFound],
    [404, 'updateAuthorization', t.authorizationNotFound],
    [409, 'createAuthorization', t.duplicateAuthorization],
    [409, 'createEnrollment', t.duplicateEnrollment],
    [422, 'createAuthorization', t.invalidAuthorization],
    [422, 'createEnrollment', t.invalidEnrollment],
    [500, 'createAuthorization', t.createAuthorizationFailed],
    [500, 'updateAuthorization', t.updateAuthorizationFailed],
    [500, 'deleteAuthorization', t.deleteAuthorizationFailed],
    [500, 'createEnrollment', t.createEnrollmentFailed],
  ] as const)(
    'falls back on HTTP %i during %s when there is no known code',
    (status, action, expected) => {
      expect(programAccessErrorMessage(new ApiError(status, 'x'), action)).toBe(expected);
    },
  );

  it('explains network errors and hides unexpected ones', () => {
    expect(programAccessErrorMessage(new ApiError(0, 'x'), 'createEnrollment')).toBe(
      messages.common.networkError,
    );
    expect(programAccessErrorMessage(new Error('boom'), 'deleteAuthorization')).toBe(
      t.deleteAuthorizationFailed,
    );
  });
});
