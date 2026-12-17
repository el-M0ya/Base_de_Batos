/**
 * Domain types and API contract for routine assignments (E8-03, RF-28).
 *
 * @remarks
 * A trainer or an administrator assigns a routine to a client (`assignment`
 * table, #204). Trainers work only with the programs they hold an active
 * authorization on; the server applies that scope from the token, and every
 * method takes the {@link StaffRole} so the in-memory API can play it. The
 * server checks that the client is enrolled in the routine's program (R6) and
 * that the same routine was never assigned to the same client before (U-9,
 * ended assignments included); the screen only informs, it never replaces
 * those checks.
 *
 * The backend returns only identifiers, so the adapter joins program and
 * trainer names. Assignments carry only the routine id; `withRoutines` joins
 * them with the routine list the screen already loaded for the picker.
 *
 * Clients and routines come from `GET /clients` and `GET /routines`, both
 * proposed in backend issue #204 (see `docs/frontend/routine-assignment.md`).
 *
 * Dates travel as `YYYY-MM-DD` strings, the format of the `DATE` columns.
 */

import type { ProgramOption } from '../../../shared/types/programOption';
import type { StaffRole } from '../../../shared/types/roles';
import type { RoutineStatus } from '../../../shared/types/routine';
import type { PersonOption } from '../../../shared/types/users';

/** Intensity stored in a routine's generation parameters (backend `IntensityLevel`). */
export type RoutineIntensity = 'LOW' | 'MEDIUM' | 'HIGH';

/**
 * Error codes the assignment endpoint sends in `ApiError.code`.
 *
 * @remarks
 * These are the backend's stable codes (`adapters/routers/_errors.py`); the
 * in-memory API sends the same ones so the screen behaves alike in both modes.
 */
export const ROUTINE_ASSIGNMENT_ERROR_CODES = {
  /** The end date is earlier than the assignment date. */
  invalidInput: 'INVALID_INPUT',
  /** A field has the wrong format (e.g. an impossible date); FastAPI validation. */
  validation: 'VALIDATION_ERROR',
  /** The routine or the client does not exist; `details.resource` says which. */
  notFound: 'RESOURCE_NOT_FOUND',
  /** The client is not enrolled in the routine's program (R6). */
  notEnrolled: 'BUSINESS_RULE_VIOLATION',
  /** The routine was already assigned to the client, even if that assignment ended (U-9). */
  duplicate: 'DUPLICATE_RESOURCE',
  /** The user may not assign routines of that program (or is a client). */
  forbidden: 'PERMISSION_DENIED',
} as const;

// `ProgramOption` lives in `shared/types` (the enrollment screen offers
// programs too); re-exported so the feature's files keep importing it from here.
export type { ProgramOption } from '../../../shared/types/programOption';

/** Choices the screen needs before a client is picked. */
export interface AssignmentOptions {
  /** Active clients, sorted by name. */
  clients: PersonOption[];
  /** Workout programs the role works with, sorted by name. */
  programs: ProgramOption[];
}

/** Share of each exercise type in a routine, as whole percentages (0 to 100). */
export interface RoutineDistribution {
  /** Strength share. */
  strength: number;
  /** Cardio share. */
  cardio: number;
  /** Flexibility share. */
  flexibility: number;
}

/** Routine the staff can pick, with what the detail panel shows. */
export interface AssignableRoutine {
  /** Routine identifier. */
  id: string;
  /** Name the trainer gave the routine. */
  name: string;
  /** Program the routine belongs to. */
  programId: string;
  /** Display name of the program. */
  programName: string;
  /** Display name of the trainer who generated it. */
  creatorName: string;
  /** Date the routine was generated. */
  creationDate: string;
  /** Review status; trainers may only assign approved routines (#204). */
  status: RoutineStatus;
  /** Number of exercises. */
  totalExercises?: number;
  /** Target intensity. */
  intensity?: RoutineIntensity;
  /** Share of each exercise type. */
  distribution?: RoutineDistribution;
}

/** Active assignment of a client, as the backend lists it. */
export interface ClientAssignment {
  /** Assignment identifier. */
  id: string;
  /** Assigned routine. */
  routineId: string;
  /** First day of the assignment. */
  startDate: string;
  /** Last day of the assignment; `null` when it has no end. */
  endDate: string | null;
}

/** Assignment with its routine's data, as the table shows it. */
export interface AssignmentRow extends ClientAssignment {
  /** The routine, or `undefined` when it is missing from the routine list. */
  routine: AssignableRoutine | undefined;
}

/** Fields sent when assigning a routine to a client. */
export interface AssignmentInput {
  /** Client receiving the routine. */
  clientId: string;
  /** Routine to assign. */
  routineId: string;
  /** First day of the assignment. */
  startDate: string;
  /** Last day of the assignment; `null` when it has no end. */
  endDate: string | null;
}

/**
 * Joins each assignment with its routine.
 *
 * @remarks
 * The screen already loads every routine for the picker, so joining here
 * avoids loading them again on every client change.
 *
 * @param assignments - Client's active assignments.
 * @param routines - Routines loaded for the picker.
 * @returns One row per assignment, in the same order.
 */
export function withRoutines(
  assignments: readonly ClientAssignment[],
  routines: readonly AssignableRoutine[],
): AssignmentRow[] {
  const byId = new Map(routines.map((routine) => [routine.id, routine]));
  return assignments.map((assignment) => ({
    ...assignment,
    routine: byId.get(assignment.routineId),
  }));
}

/**
 * Contract shared by the real and in-memory routine assignment APIs.
 *
 * @remarks
 * The create mutation resolves without a value: the hooks refresh the
 * client's assignments afterwards. `role` only scopes the in-memory API: the
 * real one sends the token and the server applies the scope.
 */
export interface RoutineAssignmentApi {
  /** Loads the clients and the programs the role works with. */
  getOptions(role: StaffRole): Promise<AssignmentOptions>;
  /** Lists the routines the role can see, newest first. */
  listRoutines(role: StaffRole): Promise<AssignableRoutine[]>;
  /** Lists the programs a client is enrolled in that the role can see, sorted by name. */
  listClientPrograms(role: StaffRole, clientId: string): Promise<ProgramOption[]>;
  /** Lists a client's active assignments (started and not ended) the role can see, newest first. */
  listClientAssignments(role: StaffRole, clientId: string): Promise<ClientAssignment[]>;
  /** Assigns a routine; the server rejects it when the client is not enrolled or it is a duplicate. */
  createAssignment(input: AssignmentInput): Promise<void>;
}
