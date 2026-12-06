import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../shared/api/apiError';
import { messages } from '../../../shared/i18n/messages';
import { routineGenerationErrorMessage } from './routineGenerationErrorMessage';

const errors = messages.routineGeneration.errors;

describe('routineGenerationErrorMessage', () => {
  it('names the exercise type the backend could not fill', () => {
    const error = new ApiError(
      422,
      'Not enough cardio exercises: 3 required by the proportions, 1 available in the covered muscle groups.',
      'INVALID_INPUT',
    );

    expect(routineGenerationErrorMessage(error)).toBe(errors.notEnoughExercises('cardio'));
    expect(routineGenerationErrorMessage(error)).toContain('ejercicios de cardio');
  });

  it.each([
    ['a missing authorization', new ApiError(403, 'denied', 'PERMISSION_DENIED'), errors.forbidden],
    ['a 403 without code', new ApiError(403, 'denied'), errors.forbidden],
    [
      'an unknown program',
      new ApiError(404, 'missing', 'RESOURCE_NOT_FOUND'),
      errors.programNotFound,
    ],
    [
      'a program without exercises',
      new ApiError(409, 'rule', 'BUSINESS_RULE_VIOLATION'),
      errors.noExercises,
    ],
    [
      'other invalid parameters',
      new ApiError(422, 'must sum to 1', 'INVALID_INPUT'),
      errors.invalidParameters,
    ],
    ['a schema error', new ApiError(422, 'bad body', 'VALIDATION_ERROR'), errors.invalidParameters],
    ['a server error', new ApiError(500, 'boom', 'INTERNAL_ERROR'), errors.generateFailed],
    ['a network error', new ApiError(0, 'offline'), messages.common.networkError],
    ['a non-API error', new Error('unexpected'), errors.generateFailed],
  ])('maps %s', (_case, error, expected) => {
    expect(routineGenerationErrorMessage(error)).toBe(expected);
  });
});
