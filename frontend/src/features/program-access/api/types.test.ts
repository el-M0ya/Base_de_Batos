import { describe, expect, it } from 'vitest';
import { scopeAllows, scopeFromPermissions } from './types';

describe('scopeAllows', () => {
  it.each([
    ['generate', 'generate', true],
    ['generate', 'validate', false],
    ['validate', 'generate', false],
    ['validate', 'validate', true],
    ['both', 'generate', true],
    ['both', 'validate', true],
  ] as const)('%s allows %s: %s', (scope, operation, expected) => {
    expect(scopeAllows(scope, operation)).toBe(expected);
  });
});

describe('scopeFromPermissions', () => {
  it.each([
    [true, true, 'both'],
    [true, false, 'generate'],
    [false, true, 'validate'],
    [false, false, null],
  ] as const)('generate=%s, validate=%s gives %s', (canGenerate, canValidate, expected) => {
    expect(scopeFromPermissions(canGenerate, canValidate)).toBe(expected);
  });
});
