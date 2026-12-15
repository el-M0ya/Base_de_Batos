import { ApiError } from '../../../shared/api/apiError';
import { sessionStore } from '../../../shared/auth/sessionStore';
import {
  EXERCISE_ERROR_CODES as CODES,
  type Exercise,
  type ExerciseApi,
  type ExerciseCatalogs,
  type ExerciseClassificationInput,
  type ExerciseCreateInput,
} from './types';

/** Longest name the backend accepts. */
const MAX_NAME_LENGTH = 150;

const catalogs: ExerciseCatalogs = {
  muscleGroups: [
    { id: '1', name: 'Pecho', description: '' },
    { id: '2', name: 'Espalda', description: '' },
    { id: '3', name: 'Piernas', description: '' },
  ],
  exerciseTypes: ['fuerza', 'cardio', 'flexibilidad'],
  intensityLevels: ['bajo', 'medio', 'alto'],
};

// Creator ids must match the demo users of `shared/auth/authApi.mock.ts`
// (`user-<email>`); otherwise no demo trainer could reclassify anything.
const SEED: readonly Exercise[] = [
  {
    id: 'exercise-1',
    name: 'Press de banca',
    description: 'Trabajo de fuerza para el pecho.',
    registrationDate: '2026-01-10',
    exerciseType: 'fuerza',
    intensity: 'alto',
    muscleGroupId: '1',
    muscleGroupName: 'Pecho',
    trainerId: 'user-trainer@forjafit.demo',
  },
  {
    id: 'exercise-2',
    name: 'Remo con barra',
    description: 'Trabajo de fuerza para la espalda.',
    registrationDate: '2026-01-11',
    exerciseType: 'fuerza',
    intensity: 'medio',
    muscleGroupId: '2',
    muscleGroupName: 'Espalda',
    trainerId: 'user-chief@forjafit.demo',
  },
  {
    id: 'exercise-3',
    name: 'Caminata ligera',
    description: 'Actividad cardiovascular de baja intensidad.',
    registrationDate: '2026-01-12',
    exerciseType: 'cardio',
    intensity: 'bajo',
    muscleGroupId: '3',
    muscleGroupName: 'Piernas',
    trainerId: 'user-trainer@forjafit.demo',
  },
];

let records: Exercise[] = structuredClone([...SEED]);
let nextId = SEED.length + 1;

function clone<T>(value: T): T {
  return structuredClone(value);
}

/** Duplicate key, like the backend's: trimmed, lower case, single spaces. */
function normalizeName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLocaleLowerCase();
}

function validateInput(input: ExerciseClassificationInput): void {
  if (
    input.muscleGroupId.trim() === '' ||
    input.exerciseType.trim() === '' ||
    input.intensity.trim() === ''
  ) {
    throw new ApiError(422, 'The exercise classification is required.', CODES.invalidInput);
  }
  if (!catalogs.muscleGroups.some((group) => group.id === input.muscleGroupId)) {
    throw new ApiError(404, 'The muscle group does not exist.', CODES.muscleGroupNotFound);
  }
  if (
    !catalogs.exerciseTypes.includes(input.exerciseType) ||
    !catalogs.intensityLevels.includes(input.intensity)
  ) {
    throw new ApiError(422, 'The exercise type or intensity is not valid.', CODES.invalidInput);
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
      id: `exercise-${nextId++}`,
      name,
      ...(description === undefined || description === '' ? {} : { description }),
      registrationDate: today(),
      exerciseType: input.exerciseType,
      intensity: input.intensity,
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
      intensity: input.intensity,
    };
    records = records.map((record) => (record.id === id ? updated : record));
    return clone(updated);
  },
};

/** Restores the demo exercises; for tests. */
export function resetExerciseApiMock(): void {
  records = structuredClone([...SEED]);
  nextId = SEED.length + 1;
}
