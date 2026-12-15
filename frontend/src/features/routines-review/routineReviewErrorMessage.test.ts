import { describe, expect, it } from 'vitest';
import { ApiError } from '../../shared/api/apiError';
import { messages } from '../../shared/i18n/messages';
import { routineReviewErrorMessage } from './routineReviewErrorMessage';

const t = messages.routineReview.errors;

describe('routineReviewErrorMessage', () => {
  it.each([
    [403, 'PERMISSION_DENIED', t.forbidden],
    [404, 'RESOURCE_NOT_FOUND', t.notFound],
    [422, 'INVALID_INPUT', t.invalid],
    [422, 'VALIDATION_ERROR', t.invalid],
    [500, 'INTERNAL_ERROR', t.serverError],
  ] as const)('maps HTTP %i (%s) to its message', (status, code, expected) => {
    expect(routineReviewErrorMessage(new ApiError(status, 'x', code))).toBe(expected);
  });

  it('explains network errors and hides unexpected ones', () => {
    expect(routineReviewErrorMessage(new ApiError(0, 'sin red'))).toBe(
      messages.common.networkError,
    );
    expect(routineReviewErrorMessage(new Error('boom'))).toBe(t.serverError);
  });
});
