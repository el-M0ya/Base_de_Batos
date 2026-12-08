import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../shared/api/apiError';
import { messages } from '../../../shared/i18n/messages';
import { adjustmentErrorMessage } from './adjustmentErrorMessage';

const t = messages.adjustments.errors;

describe('adjustmentErrorMessage', () => {
  it('uses the specific error code first', () => {
    expect(adjustmentErrorMessage(new ApiError(409, 'x', 'PENDING_REQUEST_EXISTS'), 'create')).toBe(
      t.pendingRequestExists,
    );
    expect(adjustmentErrorMessage(new ApiError(422, 'x', 'INVALID_COMPOSITION'), 'resolve')).toBe(
      t.invalidComposition,
    );
  });

  it.each([
    [403, 'create', t.routineNotAssigned],
    [403, 'resolve', t.trainerMismatch],
    [404, 'create', t.routineNotAssigned],
    [404, 'resolve', t.requestNotFound],
    [409, 'create', t.pendingRequestExists],
    [409, 'resolve', t.requestNotOpen],
    [422, 'resolve', t.invalidInput],
    [500, 'create', t.createFailed],
    [500, 'resolve', t.resolveFailed],
  ] as const)(
    'falls back on HTTP %i during %s when the code is generic',
    (status, action, expected) => {
      expect(adjustmentErrorMessage(new ApiError(status, 'x', 'PERMISSION_DENIED'), action)).toBe(
        expected,
      );
    },
  );

  it('explains network errors and hides unexpected ones', () => {
    expect(adjustmentErrorMessage(new ApiError(0, 'x'), 'create')).toBe(
      messages.common.networkError,
    );
    expect(adjustmentErrorMessage(new Error('boom'), 'resolve')).toBe(t.resolveFailed);
  });
});
