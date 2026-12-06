import { httpClient } from '../../../shared/api/httpClient';
import type { ProgramMuscleGroup, RoutineGenerationApi } from './types';

/** Workout programs; the detail includes the muscle groups it covers. */
const PROGRAMS_ENDPOINT = '/training-programs';
/** Exercise catalog, readable by any authenticated user. */
const EXERCISES_ENDPOINT = '/exercises';

/** Identifier as the backend sends it (`INTEGER` columns arrive as numbers). */
type RawId = string | number;

/** `TrainingProgramOutputDTO` fields this feature reads. */
interface RawProgram {
  muscle_groups: Array<{ id_muscle_group: RawId; name: string }>;
}

/** `ExerciseResponse` fields this feature reads. */
interface RawExercise {
  id_exercise: RawId;
  name: string;
}

/** Real HTTP implementation of the generation lookups. */
export const routineGenerationApi: RoutineGenerationApi = {
  /** Reads the program detail and keeps only its muscle groups. */
  async listProgramMuscleGroups(programId: number): Promise<ProgramMuscleGroup[]> {
    const program = await httpClient.get<RawProgram>(
      `${PROGRAMS_ENDPOINT}/${encodeURIComponent(String(programId))}`,
    );
    return program.muscle_groups.map((group) => ({
      id: Number(group.id_muscle_group),
      name: group.name,
    }));
  },

  /** Reads the whole catalog once and indexes the names by id. */
  async getExerciseNames(): Promise<ReadonlyMap<number, string>> {
    const exercises = await httpClient.get<RawExercise[]>(EXERCISES_ENDPOINT);
    return new Map(exercises.map((exercise) => [Number(exercise.id_exercise), exercise.name]));
  },
};
