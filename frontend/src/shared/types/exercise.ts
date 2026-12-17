import type { MuscleGroup } from './muscleGroup';

/** Exercise record exposed by the frontend exercise catalog. */
export interface Exercise {
  /** Unique exercise identifier. */
  id: string;
  /** Exercise name. */
  name: string;
  /** Optional exercise description. */
  description?: string;
  /** Registration date supplied by the backend. */
  registrationDate?: string;
  /** Catalog value describing the exercise type. */
  exerciseType: string;
  /** Muscle-group identifier. */
  muscleGroupId: string;
  /** Display name of the associated muscle group. */
  muscleGroupName: string;
  /** Identifier of the user who created the exercise. */
  trainerId: string;
}

/** Classification values accepted by the update operation. */
export interface ExerciseClassificationInput {
  /** Selected muscle-group identifier. */
  muscleGroupId: string;
  /** Selected exercise-type catalog value. */
  exerciseType: string;
}

/** Values sent to register a new exercise (RF-11, RF-12). */
export interface ExerciseCreateInput extends ExerciseClassificationInput {
  /** Exercise name; unique inside its muscle group. */
  name: string;
  /** Optional free-text description. */
  description?: string;
}

/** Values sent to update an exercise name and description. */
export interface ExerciseUpdateInput {
  /** Exercise name; unique inside its muscle group. */
  name: string;
  /** Optional free-text description. */
  description?: string;
}

/** Stable error codes the exercise endpoints can report. */
export const EXERCISE_ERROR_CODES = {
  duplicate: 'EXERCISE_DUPLICATE',
  exerciseNotFound: 'EXERCISE_NOT_FOUND',
  muscleGroupNotFound: 'MUSCLE_GROUP_NOT_FOUND',
  permissionDenied: 'PERMISSION_DENIED',
  invalidInput: 'INVALID_INPUT',
  validationError: 'VALIDATION_ERROR',
  /** The exercise cannot be deleted because a routine uses it. */
  businessRule: 'BUSINESS_RULE_VIOLATION',
} as const;

/** Catalog options required by the exercise classification form. */
export interface ExerciseCatalogs {
  /** Available muscle groups. */
  muscleGroups: MuscleGroup[];
  /** Available exercise-type values. */
  exerciseTypes: string[];
}

/** Data contract implemented by the real and mock exercise APIs. */
export interface ExerciseApi {
  /** Retrieves the exercise catalog. */
  list(): Promise<Exercise[]>;
  /** Retrieves classification options for the exercise form. */
  getCatalogs(): Promise<ExerciseCatalogs>;
  /** Registers an exercise authored by the signed-in trainer. */
  create(input: ExerciseCreateInput): Promise<Exercise>;
  /** Updates an exercise classification. */
  updateClassification(id: string, input: ExerciseClassificationInput): Promise<Exercise>;
  /** Updates an exercise name and description. */
  update(id: string, input: ExerciseUpdateInput): Promise<Exercise>;
  /** Deletes an exercise no routine uses (administrators only). */
  remove(id: string): Promise<void>;
}
