import { describe, expect, it } from 'vitest';
import {
  hasErrors,
  toCreateInput,
  validateClassification,
  validateNewExercise,
  type NewExerciseValues,
} from './exerciseFormRules';

const valid: NewExerciseValues = {
  name: 'Sentadilla',
  description: '',
  muscleGroupId: '3',
  exerciseType: 'fuerza',
  intensity: 'alto',
};

describe('exerciseFormRules', () => {
  it('accepts a complete new exercise', () => {
    expect(hasErrors(validateNewExercise(valid))).toBe(false);
  });

  it('requires a name and the three classification fields', () => {
    expect(
      validateNewExercise({
        ...valid,
        name: '  ',
        muscleGroupId: '',
        exerciseType: '',
        intensity: '',
      }),
    ).toEqual({
      name: 'El nombre es obligatorio.',
      muscleGroupId: 'El grupo muscular es obligatorio.',
      exerciseType: 'El tipo de ejercicio es obligatorio.',
      intensity: 'La intensidad es obligatoria.',
    });
  });

  it('limits the name to 150 characters', () => {
    expect(validateNewExercise({ ...valid, name: 'a'.repeat(151) }).name).toBe(
      'El nombre admite como máximo 150 caracteres.',
    );
    expect(validateNewExercise({ ...valid, name: 'a'.repeat(150) }).name).toBeUndefined();
  });

  it('validates a classification on its own', () => {
    expect(validateClassification(valid)).toEqual({});
  });

  it('trims the values and drops an empty description', () => {
    expect(toCreateInput({ ...valid, name: ' Sentadilla ', description: '  ' })).toEqual({
      name: 'Sentadilla',
      muscleGroupId: '3',
      exerciseType: 'fuerza',
      intensity: 'alto',
    });
    expect(toCreateInput({ ...valid, description: ' Con barra. ' }).description).toBe('Con barra.');
  });
});
