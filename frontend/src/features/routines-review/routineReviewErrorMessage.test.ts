import { describe, expect, it } from 'vitest';
import { ApiError } from '../../shared/api/apiError';
import { routineReviewErrorMessage } from './routineReviewErrorMessage';
import { messages } from '../../shared/i18n/messages';

const t = messages.routineReview.errors;

describe('routineReviewErrorMessage', () => {
  it('uses the specific error code first', () => {
    expect(routineReviewErrorMessage(new ApiError(403, 'x', 'PERMISSION_DENIED'))).toBe(
      t.forbidden,
    );
    expect(routineReviewErrorMessage(new ApiError(404, 'x', 'ROUTINE_NOT_FOUND'))).toBe(t.notFound);
    expect(routineReviewErrorMessage(new ApiError(409, 'x', 'ALREADY_REVIEWED'))).toBe(t.conflict);
    expect(routineReviewErrorMessage(new ApiError(422, 'x', 'INVALID_DECISION'))).toBe(t.invalid);
  });

  it('falls back on HTTP status when code is generic', () => {
    expect(routineReviewErrorMessage(new ApiError(403, 'x', 'GENERIC'))).toBe(t.forbidden);
    expect(routineReviewErrorMessage(new ApiError(404, 'x', 'GENERIC'))).toBe(t.notFound);
    expect(routineReviewErrorMessage(new ApiError(409, 'x', 'GENERIC'))).toBe(t.conflict);
    expect(routineReviewErrorMessage(new ApiError(422, 'x', 'GENERIC'))).toBe(t.invalid);
    expect(routineReviewErrorMessage(new ApiError(500, 'x', 'GENERIC'))).toBe(t.serverError);
  });

  it('explains network errors and hides unexpected ones', () => {
    expect(routineReviewErrorMessage(new ApiError(0, 'sin red'))).toBe(
      messages.common.networkError,
    );
    expect(routineReviewErrorMessage(new Error('boom'))).toBe(t.serverError);
  });
});
