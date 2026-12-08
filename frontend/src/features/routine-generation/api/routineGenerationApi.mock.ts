import { ApiError } from '../../../shared/api/apiError';
import {
  DEMO_EXERCISES,
  DEMO_PROGRAM_MUSCLE_GROUPS,
} from '../../../shared/api/routineCatalog.mock';
import type { ProgramMuscleGroup, RoutineGenerationApi } from './types';

/**
 * In-memory implementation of the generation lookups.
 *
 * @remarks
 * Reads the same demo catalog as the shared routine mock, so the muscle groups
 * shown in the form and the names in the result match what it generates.
 */
export const routineGenerationApiMock: RoutineGenerationApi = {
  /** Returns the demo program's muscle groups, 404 for an unknown program. */
  async listProgramMuscleGroups(programId: number): Promise<ProgramMuscleGroup[]> {
    const groups = DEMO_PROGRAM_MUSCLE_GROUPS[programId];
    if (groups === undefined) {
      throw new ApiError(404, 'workout program not found.', 'RESOURCE_NOT_FOUND');
    }
    return groups.map((group) => ({ ...group }));
  },

  /** Returns the names of the demo catalog. */
  async getExerciseNames(): Promise<ReadonlyMap<number, string>> {
    return new Map(DEMO_EXERCISES.map((exercise) => [exercise.id, exercise.name]));
  },
};
