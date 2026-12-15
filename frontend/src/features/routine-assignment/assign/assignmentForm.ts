import { formatDate } from '../../../shared/i18n/formatDate';
import { messages } from '../../../shared/i18n/messages';
import type { StaffRole } from '../../../shared/types/roles';
import { isIsoDate, todayIsoDate } from '../../../shared/utils/isoDate';
import type { AssignableRoutine, AssignmentInput } from '../api/types';

const t = messages.routineAssignment.form;

/** Values of the assign routine form, as the fields hold them. */
export interface AssignmentFormValues {
  /** Program filter; `''` shows every program. */
  programId: string;
  /** Chosen routine; `''` until one is picked. */
  routineId: string;
  /** First day, `YYYY-MM-DD`. */
  startDate: string;
  /** Last day, `YYYY-MM-DD`; `''` when it has no end. */
  endDate: string;
}

/** Field errors of the form; a missing key means the field is valid. */
export interface AssignmentFormErrors {
  routineId?: string;
  startDate?: string;
  endDate?: string;
}

/** Whether the client is enrolled in the chosen routine's program. */
export type EnrollmentCheck = 'enrolled' | 'notEnrolled' | 'unknown';

/**
 * Values of a new form: every program, no routine, starting today.
 *
 * @param today - Today as `YYYY-MM-DD`; tests pass a fixed one.
 */
export function initialAssignmentValues(today: string = todayIsoDate()): AssignmentFormValues {
  return { programId: '', routineId: '', startDate: today, endDate: '' };
}

/**
 * Routines a role may pick.
 *
 * @remarks
 * Trainers may only assign approved routines, so the review (RF-25/RF-26)
 * cannot be skipped (#204); the server rejects the rest anyway. Administrators
 * keep every status, shown with its badge.
 *
 * @param role - Staff role of the session.
 * @param routines - Routines the role sees, newest first.
 */
export function routinesOfferedTo(
  role: StaffRole,
  routines: readonly AssignableRoutine[],
): AssignableRoutine[] {
  return role === 'trainer'
    ? routines.filter((routine) => routine.status === 'APPROVED')
    : [...routines];
}

/**
 * Routines the picker offers for the program filter.
 *
 * @param routines - Every routine, newest first.
 * @param programId - Program filter; `''` keeps them all.
 */
export function routinesOfProgram(
  routines: readonly AssignableRoutine[],
  programId: string,
): AssignableRoutine[] {
  return programId === '' ? [...routines] : routines.filter((r) => r.programId === programId);
}

/**
 * Label of a routine in the picker: "Fuerza tren superior · Fuerza · 25 nov 2026".
 *
 * @remarks
 * Names are not unique, so the program and creation date tell equal ones apart.
 *
 * @param routine - Routine to label.
 */
export function routineOptionLabel(routine: AssignableRoutine): string {
  return t.routineOption(routine.name, routine.programName, formatDate(routine.creationDate));
}

/**
 * Checks whether the client is enrolled in the routine's program.
 *
 * @remarks
 * Only informs the administrator: the server makes the real check (R6).
 *
 * @param routine - Chosen routine.
 * @param enrolledProgramIds - Client's programs; `undefined` when they could not be loaded.
 */
export function enrollmentCheck(
  routine: AssignableRoutine,
  enrolledProgramIds: ReadonlySet<string> | undefined,
): EnrollmentCheck {
  if (enrolledProgramIds === undefined) return 'unknown';
  return enrolledProgramIds.has(routine.programId) ? 'enrolled' : 'notEnrolled';
}

/**
 * Validates the fields the browser can check.
 *
 * @remarks
 * Only input checks (a routine, real dates, end not before start). Enrollment
 * and duplicates are left to the server, as the issue requires.
 *
 * @param values - Current form values.
 * @returns The errors found; empty when the form can be sent.
 */
export function validateAssignment(values: AssignmentFormValues): AssignmentFormErrors {
  const errors: AssignmentFormErrors = {};
  if (values.routineId === '') errors.routineId = t.routineRequired;
  if (!isIsoDate(values.startDate)) errors.startDate = t.startDateRequired;
  if (values.endDate !== '') {
    if (!isIsoDate(values.endDate)) errors.endDate = t.endDateInvalid;
    else if (errors.startDate === undefined && values.endDate < values.startDate) {
      errors.endDate = t.endBeforeStart;
    }
  }
  return errors;
}

/**
 * Builds the request from valid form values.
 *
 * @param clientId - Client picked on the screen.
 * @param values - Values that passed `validateAssignment`.
 */
export function toAssignmentInput(clientId: string, values: AssignmentFormValues): AssignmentInput {
  return {
    clientId,
    routineId: values.routineId,
    startDate: values.startDate,
    endDate: values.endDate === '' ? null : values.endDate,
  };
}
