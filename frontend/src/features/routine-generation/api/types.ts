/** Muscle group a program covers; the form shows it as a read-only tag. */
export interface ProgramMuscleGroup {
  /** Muscle-group identifier. */
  id: number;
  /** Muscle-group name. */
  name: string;
}

/**
 * Lookups the generation screen needs besides the shared routine API.
 *
 * @remarks
 * Programs and generation itself come from `shared/api/routines`; this
 * contract only adds what the form and the result card show by name. It has
 * a real implementation (`routineGenerationApi.ts`) and an in-memory one
 * (`routineGenerationApi.mock.ts`) selected by `VITE_API_MODE`.
 */
export interface RoutineGenerationApi {
  /** Muscle groups covered by a program (`GET /training-programs/{id}`). */
  listProgramMuscleGroups(programId: number): Promise<ProgramMuscleGroup[]>;
  /**
   * Exercise names by id (`GET /exercises`).
   *
   * @remarks
   * A generated routine's composition only carries exercise ids.
   */
  getExerciseNames(): Promise<ReadonlyMap<number, string>>;
}

/**
 * Stable error codes of the routine endpoints that the screen tells apart.
 *
 * @remarks
 * Both the backend (`routers/_errors.py`) and the in-memory API send them.
 */
export const ROUTINE_GENERATION_ERROR_CODES = {
  /** No active generation authorization for the program. */
  permissionDenied: 'PERMISSION_DENIED',
  /** The program covers no muscle group, or those groups have no exercises. */
  businessRule: 'BUSINESS_RULE_VIOLATION',
  /** Invalid parameters, or not enough exercises of one type (CA-06). */
  invalidInput: 'INVALID_INPUT',
  /** The request body failed the backend's schema validation. */
  validation: 'VALIDATION_ERROR',
} as const;
