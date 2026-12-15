/** One training session recorded against an active routine assignment. */
export interface TrainingSession {
  /** Session identifier. */
  id: string;
  /** Assignment identifier used by the session endpoints. */
  assignmentId: string;
  /** Session date in `YYYY-MM-DD` format. */
  sessionDate: string;
  /** Start time. */
  startTime: string;
  /** End time. */
  endTime: string;
  /** Perceived intensity, from 1 to 10. */
  intensityPerceived: number | null;
  /** Whether the whole session was completed. */
  completed: boolean;
  /** Optional observations entered by the client. */
  observations?: string;
}

/** Fields sent when registering a training session. */
export interface TrainingSessionInput {
  sessionDate: string;
  startTime: string;
  endTime: string;
  intensityPerceived: number;
  completed: boolean;
  observations?: string;
}

/** Data access shared by the real and in-memory training-session APIs. */
export interface TrainingSessionApi {
  /** Lists the sessions recorded against one assignment. */
  listForAssignment(assignmentId: string): Promise<TrainingSession[]>;
  /** Registers a session against one assignment. */
  register(assignmentId: string, input: TrainingSessionInput): Promise<TrainingSession>;
}
