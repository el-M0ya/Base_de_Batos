import { httpClient } from '../../../shared/api/httpClient';
import type { TrainingSession, TrainingSessionApi } from './types';

/** `TrainingSessionOutputDTO` as the backend sends it. */
interface RawTrainingSession {
  id_session: number | string;
  id_assignment: number | string;
  session_date: string;
  start_time: string;
  end_time: string;
  intensity_perceived: number | null;
  completed: boolean;
  observations: string | null;
}

/** Maps a backend session row to the frontend model. */
function mapSession(raw: RawTrainingSession): TrainingSession {
  return {
    id: String(raw.id_session),
    assignmentId: String(raw.id_assignment),
    sessionDate: raw.session_date,
    startTime: raw.start_time,
    endTime: raw.end_time,
    intensityPerceived: raw.intensity_perceived,
    completed: raw.completed,
    ...(raw.observations !== null ? { observations: raw.observations } : {}),
  };
}

/** Builds the sessions endpoint for one assignment. */
function sessionsPath(assignmentId: string): string {
  return `/assignments/${encodeURIComponent(assignmentId)}/sessions`;
}

/** Real HTTP implementation of the training-session API. */
export const trainingSessionApi: TrainingSessionApi = {
  /** Lists sessions for the requested assignment. */
  async listForAssignment(assignmentId) {
    const rows = await httpClient.get<RawTrainingSession[]>(sessionsPath(assignmentId));
    return rows.map(mapSession);
  },

  /** Registers a session against the requested assignment. */
  async register(assignmentId, input) {
    const raw = await httpClient.post<RawTrainingSession>(sessionsPath(assignmentId), {
      session_date: input.sessionDate,
      start_time: input.startTime,
      end_time: input.endTime,
      intensity_perceived: input.intensityPerceived,
      completed: input.completed,
      ...(input.observations !== undefined ? { observations: input.observations } : {}),
    });
    return mapSession(raw);
  },
};
