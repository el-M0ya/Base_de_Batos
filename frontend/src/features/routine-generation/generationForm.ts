import { messages } from '../../shared/i18n/messages';
import type {
  GenerateRoutineInput,
  RoutineExerciseType,
  RoutineTargetIntensity,
} from '../../shared/types/routine';

const validation = messages.routineGeneration.validation;

/** Exercise types in the order the form shows them (and the backend fills them). */
export const EXERCISE_TYPES: readonly RoutineExerciseType[] = ['fuerza', 'cardio', 'flexibilidad'];

/** Target intensities from lowest to highest. */
export const TARGET_INTENSITIES: readonly RoutineTargetIntensity[] = ['bajo', 'medio', 'alto'];

/** Split the form starts with and "Limpiar" restores. */
export const DEFAULT_PROPORTIONS: Readonly<Record<RoutineExerciseType, number>> = {
  fuerza: 50,
  cardio: 30,
  flexibilidad: 20,
};

/** Slider step, in percentage points; multiples of 5 keep the fractions exact. */
export const PROPORTION_STEP = 5;

/** Longest routine name the backend accepts (`routine.name VARCHAR(100)`, issue #241). */
export const MAX_ROUTINE_NAME_LENGTH = 100;

/** Allowed number of exercises; the backend only requires more than 0. */
export const TOTAL_EXERCISES = { min: 1, max: 20, initial: 8 } as const;

/** What the trainer has entered in the form. */
export interface GenerationFormValues {
  /** Routine name as typed; trimmed when sent. */
  name: string;
  /** Selected program id as the select holds it; `''` while none is chosen. */
  programId: string;
  /** Selected target intensity. */
  targetIntensity: RoutineTargetIntensity;
  /** Number of exercises as typed, so the field can be empty while editing. */
  totalExercises: string;
  /** Percentage of each exercise type. */
  proportions: Record<RoutineExerciseType, number>;
}

/** Field errors shown after a submit attempt. */
export interface GenerationFormErrors {
  /** Name blank or too long. */
  name?: string;
  /** No program chosen. */
  programId?: string;
  /** Exercise count missing, not whole or out of range. */
  totalExercises?: string;
}

/**
 * Values of a fresh form.
 *
 * @returns No name, no program, medium intensity, 8 exercises and the 50/30/20 split.
 */
export function initialGenerationFormValues(): GenerationFormValues {
  return {
    name: '',
    programId: '',
    targetIntensity: 'medio',
    totalExercises: String(TOTAL_EXERCISES.initial),
    proportions: { ...DEFAULT_PROPORTIONS },
  };
}

/**
 * Adds up the three proportions.
 *
 * @param proportions - Percentage of each exercise type.
 * @returns The total percentage; the form can be sent only when it is 100.
 */
export function proportionTotal(proportions: Record<RoutineExerciseType, number>): number {
  return EXERCISE_TYPES.reduce((total, type) => total + proportions[type], 0);
}

/** Parses the exercise count, or returns `undefined` when it is not a whole number in range. */
function parseTotalExercises(text: string): number | undefined {
  if (!/^\d+$/.test(text.trim())) return undefined;
  const value = Number(text);
  return value >= TOTAL_EXERCISES.min && value <= TOTAL_EXERCISES.max ? value : undefined;
}

/**
 * Checks the fields that have a message next to them.
 *
 * @remarks
 * The proportions are not here: the total under the sliders turns red and
 * the submit button stays disabled until it reaches 100 %, so there is no
 * extra message to show.
 *
 * @param values - Current form values.
 * @returns One message per invalid field; empty when the form can be sent.
 */
export function validateGenerationForm(values: GenerationFormValues): GenerationFormErrors {
  const errors: GenerationFormErrors = {};
  const name = values.name.trim();
  if (name === '') errors.name = validation.nameRequired;
  else if (name.length > MAX_ROUTINE_NAME_LENGTH) {
    errors.name = validation.nameTooLong(MAX_ROUTINE_NAME_LENGTH);
  }
  if (values.programId === '') errors.programId = validation.programRequired;
  if (parseTotalExercises(values.totalExercises) === undefined) {
    errors.totalExercises = validation.totalExercisesInvalid(
      TOTAL_EXERCISES.min,
      TOTAL_EXERCISES.max,
    );
  }
  return errors;
}

/**
 * Builds the generation request from valid form values.
 *
 * @param values - Values that passed `validateGenerationForm`.
 * @returns The request for the shared routine API.
 */
export function toGenerateRoutineInput(values: GenerationFormValues): GenerateRoutineInput {
  return {
    name: values.name.trim(),
    programId: Number(values.programId),
    totalExercises: Number(values.totalExercises),
    targetIntensity: values.targetIntensity,
    proportions: { ...values.proportions },
  };
}
