import { httpClient } from './httpClient';
import type { MuscleGroup, MuscleGroupApi, MuscleGroupInput } from '../types/muscleGroup';

/** Endpoint used by the muscle-group catalog. */
const MUSCLE_GROUPS_ENDPOINT = '/muscle-groups';

/** Shape of a muscle group as returned by the backend before mapping. */
interface MuscleGroupDto {
  id_muscle_group: number;
  name: string;
  description?: string;
}

/**
 * Real HTTP implementation of the muscle-group API.
 *
 * @remarks
 * The feature only consumes the {@link MuscleGroupApi} contract, so changing
 * the endpoint or response mapping remains isolated to this module.
 */
export const muscleGroupApi: MuscleGroupApi = {
  /** Fetches all muscle groups from the backend. */
  list(): Promise<MuscleGroup[]> {
    return httpClient.get<MuscleGroupDto[]>(MUSCLE_GROUPS_ENDPOINT).then((groups) =>
      groups.map((g) => ({
        id: String(g.id_muscle_group),
        name: g.name,
        description: g.description ?? '',
      })),
    );
  },

  /** Sends a new muscle group to the backend. */
  create(input: MuscleGroupInput): Promise<MuscleGroup> {
    return httpClient.post<MuscleGroupDto>(MUSCLE_GROUPS_ENDPOINT, input).then((g) => ({
      id: String(g.id_muscle_group),
      name: g.name,
      description: g.description ?? '',
    }));
  },

  /** Sends an updated muscle group to the backend. */
  update(id: string, input: MuscleGroupInput): Promise<MuscleGroup> {
    return httpClient
      .put<MuscleGroupDto>(`${MUSCLE_GROUPS_ENDPOINT}/${id}`, input)
      .then((g) => ({
        id: String(g.id_muscle_group),
        name: g.name,
        description: g.description ?? '',
      }));
  },

  /** Deletes a muscle group from the backend. */
  async remove(id: string): Promise<undefined> {
    await httpClient.delete<undefined>(`${MUSCLE_GROUPS_ENDPOINT}/${id}`);
    return undefined;
  },
};
