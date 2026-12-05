import { describe, expect, it } from 'vitest';
import { messages } from '../../shared/i18n/messages';
import {
  initialGenerationFormValues,
  proportionTotal,
  toGenerateRoutineInput,
  validateGenerationForm,
  type GenerationFormValues,
} from './generationForm';

const validation = messages.routineGeneration.validation;

/** Values that pass validation. */
const valid: GenerationFormValues = { ...initialGenerationFormValues(), programId: '12' };

describe('generation form helpers', () => {
  it('starts with medium intensity, 8 exercises and the 50/30/20 split', () => {
    const values = initialGenerationFormValues();

    expect(values).toEqual({
      programId: '',
      targetIntensity: 'medio',
      totalExercises: '8',
      proportions: { fuerza: 50, cardio: 30, flexibilidad: 20 },
    });
    expect(proportionTotal(values.proportions)).toBe(100);
  });

  it('accepts a program and a whole exercise count between 1 and 20', () => {
    expect(validateGenerationForm(valid)).toEqual({});
    expect(validateGenerationForm({ ...valid, totalExercises: '1' })).toEqual({});
    expect(validateGenerationForm({ ...valid, totalExercises: '20' })).toEqual({});
  });

  it('requires a program', () => {
    expect(validateGenerationForm({ ...valid, programId: '' })).toEqual({
      programId: validation.programRequired,
    });
  });

  it.each(['', '0', '21', '2.5', '-3', 'abc'])('rejects %j exercises', (totalExercises) => {
    expect(validateGenerationForm({ ...valid, totalExercises }).totalExercises).toBe(
      validation.totalExercisesInvalid(1, 20),
    );
  });

  it('builds the API request from valid values', () => {
    expect(
      toGenerateRoutineInput({
        ...valid,
        targetIntensity: 'alto',
        totalExercises: '10',
        proportions: { fuerza: 40, cardio: 40, flexibilidad: 20 },
      }),
    ).toEqual({
      programId: 12,
      totalExercises: 10,
      targetIntensity: 'alto',
      proportions: { fuerza: 40, cardio: 40, flexibilidad: 20 },
    });
  });
});
