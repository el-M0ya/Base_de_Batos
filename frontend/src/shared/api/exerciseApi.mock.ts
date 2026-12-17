import { ApiError } from './apiError';
import { DEMO_EXERCISES, DEMO_MUSCLE_GROUPS } from './routineCatalog.mock';
import { sessionStore } from '../auth/sessionStore';
import {
  EXERCISE_ERROR_CODES as CODES,
  type Exercise,
  type ExerciseApi,
  type ExerciseCatalogs,
  type ExerciseClassificationInput,
  type ExerciseCreateInput,
  type ExerciseUpdateInput,
} from '../types/exercise';

/** Longest name the backend accepts. */
const MAX_NAME_LENGTH = 150;

const catalogs: ExerciseCatalogs = {
  muscleGroups: DEMO_MUSCLE_GROUPS.map((group) => ({
    id: String(group.id),
    name: group.name,
    description: '',
  })),
  exerciseTypes: ['fuerza', 'cardio', 'flexibilidad'],
};

/** Demo trainers who registered the seed exercises, alternately. */
const SEED_CREATORS = ['user-trainer@forjafit.demo', 'user-chief@forjafit.demo'] as const;

/**
 * Demo exercises: the shared catalog that the routine mocks also use, so the
 * exercises of a demo or generated routine are found here by id.
 *
 * @remarks
 * Creator ids must match the demo users of `shared/auth/authApi.mock.ts`
 * (`user-<email>`); otherwise no demo trainer could reclassify anything.
 */
const SEED: readonly Exercise[] = DEMO_EXERCISES.map((exercise, index) => ({
  id: String(exercise.id),
  name: exercise.name,
  registrationDate: '2026-01-10',
  exerciseType: exercise.type,
  muscleGroupId: String(exercise.muscleGroupId),
  muscleGroupName:
    DEMO_MUSCLE_GROUPS.find((group) => group.id === exercise.muscleGroupId)?.name ?? '',
  trainerId: SEED_CREATORS[index % SEED_CREATORS.length] ?? SEED_CREATORS[0],
}));

/**
 * Ids of the seed exercises. The demo routines are built from them, so the
 * mock treats them as used by a routine and refuses to delete them, like the
 * backend does; exercises registered during the demo can be deleted.
 */
const SEED_IDS: ReadonlySet<string> = new Set(SEED.map((exercise) => exercise.id));

/** First id after the seed, like the table's identity column. */
const FIRST_NEW_ID = Math.max(...DEMO_EXERCISES.map((exercise) => exercise.id)) + 1;

let records: Exercise[] = structuredClone([...SEED]);
let nextId = FIRST_NEW_ID;

function clone<T>(value: T): T {
  return structuredClone(value);
}

/** Duplicate key, like the backend's: trimmed, lower case, single spaces. */
function normalizeName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLocaleLowerCase();
}

function validateInput(input: ExerciseClassificationInput): void {
  if (input.muscleGroupId.trim() === '' || input.exerciseType.trim() === '') {
    throw new ApiError(422, 'The exercise classification is required.', CODES.invalidInput);
  }
  if (!catalogs.muscleGroups.some((group) => group.id === input.muscleGroupId)) {
    throw new ApiError(404, 'The muscle group does not exist.', CODES.muscleGroupNotFound);
  }
  if (!catalogs.exerciseTypes.includes(input.exerciseType)) {
    throw new ApiError(422, 'The exercise type is not valid.', CODES.invalidInput);
  }
}

/**
 * Rejects a name already used in the muscle group, with the same `details`
 * shape as the backend (`existing` summarizes the conflicting exercise).
 */
function ensureNoDuplicate(name: string, muscleGroupId: string, ignoreId?: string): void {
  const duplicate = records.find(
    (candidate) =>
      candidate.id !== ignoreId &&
      normalizeName(candidate.name) === normalizeName(name) &&
      candidate.muscleGroupId === muscleGroupId,
  );
  if (duplicate !== undefined) {
    throw new ApiError(
      409,
      'An exercise with the same name already exists in the muscle group.',
      CODES.duplicate,
      {
        resource: 'exercise',
        existing: {
          id_exercise: duplicate.id,
          name: duplicate.name,
          muscle_group_id: duplicate.muscleGroupId,
        },
      },
    );
  }
}

/** Today as `YYYY-MM-DD`, like the backend's default registration date. */
function today(): string {
  return new Date().toISOString().slice(0, 10);
}

/** In-memory exercise API with the backend's rules and error codes. */
export const exerciseApiMock: ExerciseApi = {
  /** Returns a copy of the demo exercise catalog. */
  async list(): Promise<Exercise[]> {
    return clone(records);
  },

  /** Returns a copy of the demo classification catalogs. */
  async getCatalogs(): Promise<ExerciseCatalogs> {
    return clone(catalogs);
  },

  /** Registers an exercise for the signed-in trainer, as the backend does. */
  async create(input: ExerciseCreateInput): Promise<Exercise> {
    const user = sessionStore.readUser();
    if (user?.role !== 'trainer') {
      throw new ApiError(403, 'Only trainers can register exercises.', CODES.permissionDenied);
    }
    const name = input.name.trim();
    if (name === '' || name.length > MAX_NAME_LENGTH) {
      throw new ApiError(422, 'The exercise name is not valid.', CODES.invalidInput);
    }
    validateInput(input);
    ensureNoDuplicate(name, input.muscleGroupId);

    const description = input.description?.trim();
    const group = catalogs.muscleGroups.find((item) => item.id === input.muscleGroupId);
    const created: Exercise = {
      id: String(nextId++),
      name,
      ...(description === undefined || description === '' ? {} : { description }),
      registrationDate: today(),
      exerciseType: input.exerciseType,
      muscleGroupId: input.muscleGroupId,
      muscleGroupName: group?.name ?? '',
      trainerId: String(user.id),
    };
    records = [...records, created];
    return clone(created);
  },

  /** Updates a demo classification with the same validation errors as the API. */
  async updateClassification(id: string, input: ExerciseClassificationInput): Promise<Exercise> {
    validateInput(input);
    const current = records.find((record) => record.id === id);
    if (current === undefined) {
      throw new ApiError(404, 'The exercise does not exist.', CODES.exerciseNotFound);
    }
    ensureNoDuplicate(current.name, input.muscleGroupId, current.id);

    const group = catalogs.muscleGroups.find((item) => item.id === input.muscleGroupId);
    const updated: Exercise = {
      ...current,
      muscleGroupId: input.muscleGroupId,
      muscleGroupName: group?.name ?? '',
      exerciseType: input.exerciseType,
    };
    records = records.map((record) => (record.id === id ? updated : record));
    return clone(updated);
  },

  /** Updates a demo exercise name/description with the same validation errors as the API. */
  async update(id: string, input: ExerciseUpdateInput): Promise<Exercise> {
    const user = sessionStore.readUser();
    if (user?.role !== 'trainer') {
      throw new ApiError(403, 'Only trainers can update exercises.', CODES.permissionDenied);
    }
    const name = input.name.trim();
    if (name === '' || name.length > MAX_NAME_LENGTH) {
      throw new ApiError(422, 'The exercise name is not valid.', CODES.invalidInput);
    }
    const current = records.find((record) => record.id === id);
    if (current === undefined) {
      throw new ApiError(404, 'The exercise does not exist.', CODES.exerciseNotFound);
    }
    if (String(current.trainerId) !== String(user.id)) {
      throw new ApiError(
        403,
        'Only the trainer who created the exercise can update it.',
        CODES.permissionDenied,
      );
    }
    ensureNoDuplicate(name, current.muscleGroupId, current.id);

    const description = input.description?.trim();
    const updated: Exercise = {
      ...current,
      name,
      ...(description === undefined || description === '' ? {} : { description }),
    };
    records = records.map((record) => (record.id === id ? updated : record));
    return clone(updated);
  },

  /** Deletes a demo exercise with the backend's rules: administrators only, unused only. */
  async remove(id: string): Promise<void> {
    const user = sessionStore.readUser();
    if (user?.role !== 'administrator') {
      throw new ApiError(403, 'Only administrators can delete exercises.', CODES.permissionDenied);
    }
    if (!records.some((record) => record.id === id)) {
      throw new ApiError(404, 'The exercise does not exist.', CODES.exerciseNotFound);
    }
    if (SEED_IDS.has(id)) {
      throw new ApiError(
        409,
        'The exercise cannot be deleted because a routine references it.',
        CODES.businessRule,
      );
    }
    records = records.filter((record) => record.id !== id);
  },
};

/** Restores the demo exercises; for tests. */
export function resetExerciseApiMock(): void {
  records = structuredClone([...SEED]);
  nextId = FIRST_NEW_ID;
}
