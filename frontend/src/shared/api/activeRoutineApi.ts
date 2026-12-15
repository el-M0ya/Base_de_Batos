import { ApiError } from './apiError';
import { httpClient } from './httpClient';
import { messages } from '../i18n/messages';
import { routineName } from '../i18n/routineName';
import type { ActiveRoutine, ActiveRoutineApi, RoutineIntensity } from '../types/activeRoutine';

/** Active routine as `GET /assignments/clients/{id}/active-routine` sends it. */
export interface RawActiveRoutine {
  id_routine: number;
  /** Sent once backend issue #241 is done; until then the routine shows "Rutina #id". */
  name?: string | null;
  id_workout_program: number;
  parameters: { intensity_level: string };
  composition: {
    id_exercise: number;
    execution_order: number;
    sets: number;
    repetitions: number;
    rest_seconds: number;
  }[];
}

/** Active assignment as `GET /assignments/client/{id}` sends it. */
export interface RawAssignment {
  id_routine: number;
  assignment_date: string;
  end_date: string | null;
}

/** Only the fields the card needs from `GET /training-programs`. */
export interface RawProgram {
  id_workout_program: number;
  name: string;
}

/** Only the fields the card needs from `GET /exercises`. */
export interface RawExercise {
  id_exercise: number;
  name: string;
}

const INTENSITIES: readonly RoutineIntensity[] = ['LOW', 'MEDIUM', 'HIGH'];

/**
 * Joins the active routine with its assignment, program and exercise names.
 *
 * @remarks
 * Missing names fall back to "Programa #id" / "Ejercicio #id", so a catalog
 * that changed never hides the routine.
 *
 * @param routine - Active routine.
 * @param assignments - The client's active assignments (for the dates).
 * @param programs - Every workout program.
 * @param exercises - Every exercise.
 */
export function toActiveRoutine(
  routine: RawActiveRoutine,
  assignments: readonly RawAssignment[],
  programs: readonly RawProgram[],
  exercises: readonly RawExercise[],
): ActiveRoutine {
  const assignment = assignments.find((item) => item.id_routine === routine.id_routine);
  const program = programs.find((item) => item.id_workout_program === routine.id_workout_program);
  const exerciseNames = new Map(exercises.map((item) => [item.id_exercise, item.name]));
  const intensity = routine.parameters.intensity_level.toUpperCase() as RoutineIntensity;

  return {
    routineId: String(routine.id_routine),
    name: routineName(routine.name, routine.id_routine),
    programName:
      program?.name ?? messages.routineDetail.programReference(String(routine.id_workout_program)),
    intensity: INTENSITIES.includes(intensity) ? intensity : 'MEDIUM',
    startDate: assignment?.assignment_date ?? null,
    endDate: assignment?.end_date ?? null,
    exercises: [...routine.composition]
      .sort((a, b) => a.execution_order - b.execution_order)
      .map((entry, index) => ({
        order: index + 1,
        exerciseId: String(entry.id_exercise),
        name:
          exerciseNames.get(entry.id_exercise) ??
          messages.routineDetail.exerciseFallback(String(entry.id_exercise)),
        sets: entry.sets,
        repetitions: entry.repetitions,
        restSeconds: entry.rest_seconds,
      })),
  };
}

/**
 * HTTP implementation of the active routine API.
 *
 * @remarks
 * The backend answers 404 when the client has no active routine; that is an
 * empty state, not an error. The three lookups run in parallel once the
 * routine is known. A client may call all four endpoints for themself.
 */
export const activeRoutineApi: ActiveRoutineApi = {
  /** Reads the active routine (404 → `null`), then joins its dates and names. */
  async getActiveRoutine(clientId) {
    const id = encodeURIComponent(clientId);
    let routine: RawActiveRoutine;
    try {
      routine = await httpClient.get<RawActiveRoutine>(`/assignments/clients/${id}/active-routine`);
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return null;
      throw error;
    }

    const [assignments, programs, exercises] = await Promise.all([
      httpClient.get<RawAssignment[]>(`/assignments/client/${id}`),
      httpClient.get<RawProgram[]>('/training-programs'),
      httpClient.get<RawExercise[]>('/exercises'),
    ]);
    return toActiveRoutine(routine, assignments, programs, exercises);
  },
};
