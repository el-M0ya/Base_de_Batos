import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../shared/api/apiError';
import { messages } from '../../../shared/i18n/messages';
import { routineAssignmentErrorMessage } from './routineAssignmentErrorMessage';

const t = messages.routineAssignment.errors;

describe('routineAssignmentErrorMessage', () => {
  it.each([
    [409, 'BUSINESS_RULE_VIOLATION', t.notEnrolled],
    [409, 'DUPLICATE_RESOURCE', t.duplicate],
    [422, 'INVALID_INPUT', t.invalidDateRange],
    [422, 'VALIDATION_ERROR', t.invalidDate],
    [403, 'PERMISSION_DENIED', t.forbidden],
  ] as const)('uses the code of a %i %s first', (status, code, expected) => {
    expect(routineAssignmentErrorMessage(new ApiError(status, 'x', code))).toBe(expected);
  });

  it('tells a missing routine from a missing client through the details', () => {
    const missing = (resource: string) =>
      new ApiError(404, 'x', 'RESOURCE_NOT_FOUND', { resource, identifier: 1 });

    expect(routineAssignmentErrorMessage(missing('routine'))).toBe(t.routineNotFound);
    expect(routineAssignmentErrorMessage(missing('client'))).toBe(t.clientNotFound);
  });

  it.each([
    [403, t.forbidden],
    [404, t.routineNotFound],
    [409, t.duplicate],
    [422, t.invalidAssignment],
    [500, t.createFailed],
  ] as const)('falls back on HTTP %i when there is no known code', (status, expected) => {
    expect(routineAssignmentErrorMessage(new ApiError(status, 'x'))).toBe(expected);
  });

  it('explains network errors and hides unexpected ones', () => {
    expect(routineAssignmentErrorMessage(new ApiError(0, 'x'))).toBe(messages.common.networkError);
    expect(routineAssignmentErrorMessage(new Error('boom'))).toBe(t.createFailed);
  });
});
