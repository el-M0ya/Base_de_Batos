import { httpClient } from './httpClient';
import type {
  Exercise,
  ExerciseApi,
  ExerciseCatalogs,
  ExerciseClassificationInput,
  ExerciseCreateInput,
  ExerciseUpdateInput,
} from '../types/exercise';

const EXERCISES_ENDPOINT = '/exercises';
// The form catalogs live under `/catalogs`, not under `/exercises`.
const CATALOGS_ENDPOINT = '/catalogs/exercises';

interface RawExercise {
  id?: string | number;
  id_exercise?: string | number;
  name: string;
  description?: string | null;
  registrationDate?: string;
  registration_date?: string;
  exerciseType?: string;
  exercise_type?: string;
  muscleGroupId?: string | number;
  muscle_group_id?: string | number;
  muscleGroupName?: string;
  muscle_group_name?: string;
  trainerId?: string | number;
  trainer_id?: string | number;
}

interface RawCatalogs {
  muscleGroups?: Array<{
    id?: string | number;
    id_muscle_group?: string | number;
    name: string;
  }>;
  muscle_groups?: Array<{
    id?: string | number;
    id_muscle_group?: string | number;
    name: string;
  }>;
  exerciseTypes?: string[];
  exercise_types?: string[];
}

function requireIdentifier(value: string | number | undefined, field: string): string {
  if (value === undefined || value === '') {
    throw new Error(`La respuesta de ejercicios no contiene ${field}.`);
  }
  return String(value);
}

function mapExercise(raw: RawExercise): Exercise {
  return {
    id: requireIdentifier(raw.id ?? raw.id_exercise, 'id'),
    name: raw.name,
    ...(raw.description === undefined || raw.description === null
      ? {}
      : { description: raw.description }),
    ...((raw.registrationDate ?? raw.registration_date)
      ? { registrationDate: raw.registrationDate ?? raw.registration_date }
      : {}),
    exerciseType: raw.exerciseType ?? raw.exercise_type ?? '',
    muscleGroupId: requireIdentifier(raw.muscleGroupId ?? raw.muscle_group_id, 'muscle_group_id'),
    muscleGroupName: raw.muscleGroupName ?? raw.muscle_group_name ?? '',
    trainerId: requireIdentifier(raw.trainerId ?? raw.trainer_id, 'trainer_id'),
  };
}

function mapCatalogs(raw: RawCatalogs): ExerciseCatalogs {
  const muscleGroups = raw.muscleGroups ?? raw.muscle_groups ?? [];
  return {
    muscleGroups: muscleGroups.map((group) => ({
      id: requireIdentifier(group.id ?? group.id_muscle_group, 'id_muscle_group'),
      name: group.name,
      description: '',
    })),
    exerciseTypes: raw.exerciseTypes ?? raw.exercise_types ?? [],
  };
}

/**
 * Classification body in the backend's shape. The reclassification endpoint
 * forbids unknown fields, so camelCase keys would be rejected with a 422.
 */
function toClassificationBody(input: ExerciseClassificationInput) {
  return {
    muscle_group_id: Number(input.muscleGroupId),
    exercise_type: input.exerciseType,
  };
}

/** Update body in the backend's shape. The endpoint forbids unknown fields,
 * so camelCase keys would be rejected with a 422. Only the description is
 * sent when something was written. */
function toUpdateBody(input: ExerciseUpdateInput) {
  return {
    name: input.name.trim(),
    ...(input.description !== undefined && input.description.trim() !== ''
      ? { description: input.description.trim() }
      : {}),
  };
}

/** Real HTTP implementation for the exercise data contract. */
export const exerciseApi: ExerciseApi = {
  /** Retrieves and normalizes exercises from the backend. */
  async list(): Promise<Exercise[]> {
    const records = await httpClient.get<RawExercise[]>(EXERCISES_ENDPOINT);
    return records.map(mapExercise);
  },

  /** Retrieves and normalizes exercise classification catalogs. */
  async getCatalogs(): Promise<ExerciseCatalogs> {
    const catalogs = await httpClient.get<RawCatalogs>(CATALOGS_ENDPOINT);
    return mapCatalogs(catalogs);
  },

  /** Registers an exercise; the backend takes the creator from the token. */
  async create(input: ExerciseCreateInput): Promise<Exercise> {
    const record = await httpClient.post<RawExercise>(EXERCISES_ENDPOINT, {
      name: input.name,
      ...(input.description === undefined ? {} : { description: input.description }),
      ...toClassificationBody(input),
    });
    return mapExercise(record);
  },

  /** Updates a classification and normalizes the returned exercise. */
  async updateClassification(id: string, input: ExerciseClassificationInput): Promise<Exercise> {
    const record = await httpClient.put<RawExercise>(
      `${EXERCISES_ENDPOINT}/${encodeURIComponent(id)}/classification`,
      toClassificationBody(input),
    );
    return mapExercise(record);
  },

  /** Updates the name and optional description of an exercise. */
  async update(id: string, input: ExerciseUpdateInput): Promise<Exercise> {
    const record = await httpClient.put<RawExercise>(
      `${EXERCISES_ENDPOINT}/${encodeURIComponent(id)}`,
      toUpdateBody(input),
    );
    return mapExercise(record);
  },

  /** Deletes an exercise; the backend answers 409 when a routine uses it. */
  async remove(id: string): Promise<void> {
    await httpClient.delete<RawExercise>(`${EXERCISES_ENDPOINT}/${encodeURIComponent(id)}`);
  },
};
