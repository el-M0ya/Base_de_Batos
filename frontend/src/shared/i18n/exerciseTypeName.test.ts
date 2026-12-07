import { describe, expect, it } from 'vitest';
import { exerciseTypeName, isKnownExerciseType } from './exerciseTypeName';

describe('exerciseTypeName', () => {
  it('names known types and leaves the rest untouched', () => {
    expect(exerciseTypeName('fuerza')).toBe('Fuerza');
    expect(exerciseTypeName('cardio')).toBe('Cardio');
    expect(exerciseTypeName('flexibilidad')).toBe('Flexibilidad');
    expect(exerciseTypeName('otro')).toBe('otro');
  });

  it('recognizes only the three backend types', () => {
    expect(isKnownExerciseType('cardio')).toBe(true);
    expect(isKnownExerciseType('Cardio')).toBe(false);
  });
});
