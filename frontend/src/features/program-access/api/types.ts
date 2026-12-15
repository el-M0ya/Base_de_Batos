/**
 * Domain types and API contract for trainer authorizations and client
 * enrollments (E5-05).
 *
 * @remarks
 * Both records give someone access to a workout program:
 * - an authorization lets a trainer generate routines, validate them or both
 *   in a program during a validity period (RF-16, `authorises` table); the
 *   backend checks it before generating or validating (RF-18);
 * - an enrollment registers a client in a program on a date (RF-17,
 *   `inscribed` table).
 *
 * The backend only returns identifiers, so the adapter joins the trainer,
 * client and program names from `/users` and `/training-programs`. Trainer
 * and client ids are the user id (`id_trainer` = `id_client` = `id_user`).
 *
 * Dates travel as `YYYY-MM-DD` strings, the format of the `DATE` columns.
 */

import type { ProgramOption } from '../../../shared/types/programOption';
import type { StaffRole } from '../../../shared/types/roles';
import type { PersonOption } from '../../../shared/types/users';

/**
 * Operations an authorization allows.
 *
 * @remarks
 * The backend stores two flags (`can_generate`, `can_validate`) and rejects
 * an authorization with neither. A single choice makes that state impossible
 * to represent; the adapter converts it to and from the two flags.
 */
export type AuthorizationScope = 'generate' | 'validate' | 'both';

/** One operation an authorization can allow. */
export type AuthorizationOperation = 'generate' | 'validate';

/**
 * Returns whether a scope allows an operation.
 *
 * @param scope - Scope of the authorization.
 * @param operation - Operation to check.
 */
export function scopeAllows(scope: AuthorizationScope, operation: AuthorizationOperation): boolean {
  return scope === 'both' || scope === operation;
}

/**
 * Builds a scope from the two permissions (backend flags or form checkboxes).
 *
 * @param canGenerate - Whether routine generation is allowed.
 * @param canValidate - Whether routine validation is allowed.
 * @returns The scope, or `null` when neither is allowed (not a valid authorization).
 */
export function scopeFromPermissions(
  canGenerate: boolean,
  canValidate: boolean,
): AuthorizationScope | null {
  if (canGenerate && canValidate) return 'both';
  if (canGenerate) return 'generate';
  return canValidate ? 'validate' : null;
}

/**
 * Error codes the program-access API reports in `ApiError.code`.
 *
 * @remarks
 * The in-memory API sends them; the real backend currently sends only the
 * HTTP status, so `programAccessErrorMessage` falls back on it.
 */
export const PROGRAM_ACCESS_ERROR_CODES = {
  /** The trainer already has an authorization, or the client an enrollment, for the program. */
  duplicate: 'DUPLICATE',
  /** The trainer, client or program does not exist. */
  referenceNotFound: 'REFERENCE_NOT_FOUND',
  /** A date is missing or is not a valid calendar date. */
  invalidDate: 'INVALID_DATE',
  /** The end date is earlier than the start date. */
  invalidDateRange: 'INVALID_DATE_RANGE',
  /** The authorization to update or revoke does not exist. */
  authorizationNotFound: 'AUTHORIZATION_NOT_FOUND',
} as const;

// `PersonOption` moved to `shared/types` (E8-03 picks clients too); re-exported
// so the feature's files keep importing it from here.
export type { PersonOption } from '../../../shared/types/users';

// `ProgramOption` lives in `shared/types` (the assignment screen offers
// programs too); re-exported so the feature's files keep importing it from here.
export type { ProgramOption } from '../../../shared/types/programOption';

/** Choices the authorization screen needs (administrators only). */
export interface ProgramAccessOptions {
  /** Active trainers, sorted by name. */
  trainers: PersonOption[];
  /** Active clients, sorted by name. */
  clients: PersonOption[];
  /** Workout programs, sorted by name. */
  programs: ProgramOption[];
}

/**
 * Choices the enrollment screen needs.
 *
 * @remarks
 * Trainers enroll clients too (#204): they get every active client but only
 * the programs they hold an active authorization on.
 */
export interface EnrollmentOptions {
  /** Active clients, sorted by name. */
  clients: PersonOption[];
  /** Workout programs the role works with, sorted by name. */
  programs: ProgramOption[];
}

/** Identifies one authorization: a trainer has at most one per program. */
export interface AuthorizationKey {
  /** Authorized trainer. */
  trainerId: string;
  /** Program the authorization applies to. */
  programId: string;
}

/** Fields sent when creating or updating an authorization. */
export interface AuthorizationInput extends AuthorizationKey {
  /** Operations the trainer may perform in the program. */
  scope: AuthorizationScope;
  /** First day of the validity period. */
  startDate: string;
  /** Last day of the validity period; `null` when it has no end. */
  endDate: string | null;
}

/** Authorization as shown in the administration list. */
export interface TrainerAuthorization extends AuthorizationInput {
  /** Display name of the trainer. */
  trainerName: string;
  /** Display name of the program. */
  programName: string;
}

/** Optional filters of the authorization list; an omitted filter matches everything. */
export interface AuthorizationFilter {
  /** Only this trainer's authorizations. */
  trainerId?: string;
  /** Only the authorizations of this program. */
  programId?: string;
}

/** Fields sent when enrolling a client in a program. */
export interface EnrollmentInput {
  /** Client to enroll. */
  clientId: string;
  /** Program the client joins. */
  programId: string;
  /** Date of the enrollment. */
  enrollmentDate: string;
}

/** Enrollment as shown in a client's list. */
export interface ClientEnrollment extends EnrollmentInput {
  /** Display name of the client. */
  clientName: string;
  /** Display name of the program. */
  programName: string;
}

/**
 * Contract shared by the real and in-memory program-access APIs.
 *
 * @remarks
 * Mutations resolve without a value: the hooks refresh the lists afterwards,
 * which already carry the joined names. The enrollment queries take the
 * {@link StaffRole}: the real API ignores it (the server scopes by token)
 * and the in-memory one uses it to play the trainer scope of #204.
 */
export interface ProgramAccessApi {
  /** Loads the trainers, clients and programs the authorization screen offers. */
  getOptions(): Promise<ProgramAccessOptions>;
  /** Loads the clients and the programs the role may enroll them in. */
  getEnrollmentOptions(role: StaffRole): Promise<EnrollmentOptions>;
  /** Lists authorizations, sorted by trainer and program name. */
  listAuthorizations(filter: AuthorizationFilter): Promise<TrainerAuthorization[]>;
  /** Creates an authorization; rejects with 409 when the trainer already has one for the program. */
  createAuthorization(input: AuthorizationInput): Promise<void>;
  /** Replaces the scope and period of an existing authorization; 404 when it no longer exists. */
  updateAuthorization(input: AuthorizationInput): Promise<void>;
  /** Revokes (deletes) an authorization; 404 when it no longer exists. */
  deleteAuthorization(key: AuthorizationKey): Promise<void>;
  /** Lists a client's enrollments the role sees, newest first; 404 when the client does not exist. */
  listClientEnrollments(role: StaffRole, clientId: string): Promise<ClientEnrollment[]>;
  /** Enrolls a client; rejects with 409 when already enrolled and 404 for unknown references. */
  createEnrollment(input: EnrollmentInput): Promise<void>;
}
