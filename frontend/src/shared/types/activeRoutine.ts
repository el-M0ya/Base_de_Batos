/**
 * Domain model and API contract of the client's active routine.
 *
 * @remarks
 * `GET /assignments/clients/{id}/active-routine` only returns identifiers, so
 * the adapter joins the assignment dates, the program name and the exercise
 * names before the screens see it.
 */

/** Target intensity of a routine, as the backend `IntensityLevel` enum. */
export type RoutineIntensity = 'LOW' | 'MEDIUM' | 'HIGH';

/** One exercise of the routine, in execution order. */
export interface ActiveRoutineExercise {
  /** Position in the routine, starting at 1. */
  order: number;
  /** Exercise identifier. */
  exerciseId: string;
  /** Exercise name. */
  name: string;
  /** Number of sets. */
  sets: number;
  /** Repetitions per set. */
  repetitions: number;
  /** Rest between sets, in seconds. */
  restSeconds: number;
}

/** The routine a client has assigned today, with everything the card shows. */
export interface ActiveRoutine {
  /** Routine identifier. */
  routineId: string;
  /** Name the trainer gave the routine. */
  name: string;
  /** Name of the routine's workout program. */
  programName: string;
  /** Target intensity. */
  intensity: RoutineIntensity;
  /** First day of the assignment (`YYYY-MM-DD`), or `null` if it could not be found. */
  startDate: string | null;
  /** Last day of the assignment, or `null` when it has no end. */
  endDate: string | null;
  /** Exercises in execution order. */
  exercises: ActiveRoutineExercise[];
}

/** Data access of the active routine (real adapter or in-memory mock). */
export interface ActiveRoutineApi {
  /**
   * Returns the client's active routine, or `null` when they have none.
   *
   * @param clientId - Client (same id as their user account).
   */
  getActiveRoutine(clientId: string): Promise<ActiveRoutine | null>;
}
