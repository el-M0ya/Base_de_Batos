import { httpClient } from '../../../shared/api/httpClient';
import type { TrainingProgram, TrainingProgramApi, TrainingProgramInput } from './types';

/** Endpoint used by the training-program administration API. */
const PROGRAMS_ENDPOINT = '/training-programs';

/** Shape of a training program as returned by the backend before mapping. */
interface TrainingProgramDto {
  id_workout_program: number;
  name: string;
  objective: string;
  muscle_group_ids: number[];
  muscle_groups?: Array<{ id_muscle_group: number; name: string; description?: string }>;
}

/**
 * Real HTTP implementation of the training-program API.
 *
 * @remarks
 * The backend responds with snake_case fields; this layer maps them to the
 * camelCase contract the rest of the frontend consumes.
 */
export const trainingProgramApi: TrainingProgramApi = {
  /** Retrieves programs and their associated muscle groups. */
  list(): Promise<TrainingProgram[]> {
    return httpClient.get<TrainingProgramDto[]>(PROGRAMS_ENDPOINT).then((programs) =>
      programs.map((p) => ({
        id: String(p.id_workout_program),
        name: p.name,
        objective: p.objective,
        muscleGroupIds: p.muscle_group_ids.map(String),
        muscleGroups: (p.muscle_groups ?? []).map((g) => ({
          id: String(g.id_muscle_group),
          name: g.name,
          description: g.description ?? '',
        })),
      })),
    );
  },

  /** Creates a program with its selected muscle groups. */
  create(input: TrainingProgramInput): Promise<TrainingProgram> {
    return httpClient
      .post<TrainingProgramDto>(PROGRAMS_ENDPOINT, {
        name: input.name,
        objective: input.objective,
        muscle_group_ids: input.muscleGroupIds.map(Number),
      })
      .then((g) => ({
        id: String(g.id_workout_program),
        name: g.name,
        objective: g.objective,
        muscleGroupIds: g.muscle_group_ids.map(String),
        muscleGroups: (g.muscle_groups ?? []).map((m) => ({
          id: String(m.id_muscle_group),
          name: m.name,
          description: m.description ?? '',
        })),
      }));
  },

  /** Updates a program and its selected muscle groups. */
  update(id: string, input: TrainingProgramInput): Promise<TrainingProgram> {
    return httpClient
      .put<TrainingProgramDto>(`${PROGRAMS_ENDPOINT}/${id}`, {
        name: input.name,
        objective: input.objective,
        muscle_group_ids: input.muscleGroupIds.map(Number),
      })
      .then((g) => ({
        id: String(g.id_workout_program),
        name: g.name,
        objective: g.objective,
        muscleGroupIds: g.muscle_group_ids.map(String),
        muscleGroups: (g.muscle_groups ?? []).map((m) => ({
          id: String(m.id_muscle_group),
          name: m.name,
          description: m.description ?? '',
        })),
      }));
  },

  /** Deletes a program and its associations. */
  async remove(id: string): Promise<undefined> {
    await httpClient.delete<undefined>(`${PROGRAMS_ENDPOINT}/${id}`);
    return undefined;
  },
};
