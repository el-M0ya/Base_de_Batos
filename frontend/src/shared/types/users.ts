/**
 * Domain types for user account and profile administration (E4-06).
 *
 * @remarks
 * They model what the administrator reads and manages about accounts and
 * profiles. They live in `shared/types` so the `users` feature and any other
 * feature can use them without importing from each other (E3-02 dependency
 * rule). The mapping to the backend's `UserResponse` (uppercase roles,
 * `active` flag, nested profiles) is done in `features/users/api/usersApi.ts`.
 */
export type UserRole = 'administrator' | 'trainer' | 'client';

/**
 * Status of a user account.
 *
 * @remarks
 * Deactivation is a soft delete (RNF-11): the record is kept so routines,
 * assignments and sessions stay traceable.
 */
export type AccountStatus = 'active' | 'inactive';

/**
 * Session capabilities of a user.
 *
 * @remarks
 * `can_generate` lets the user generate routines; `can_validate` lets them
 * review routines. Both are per program and time-bound, but the session keeps
 * the value derived for the signed-in user.
 */
export interface UserCapabilities {
  /** Can generate routines in a program. */
  can_generate: boolean;
  /** Can validate (review, approve, reject) routines in a program. */
  can_validate: boolean;
}

/**
 * Trainer profile (RF-04).
 */
export interface TrainerProfile {
  /** Trainer's specialty. */
  specialty: string;
}

/**
 * Client profile (RF-05).
 */
export interface ClientProfile {
  /** Client's age (positive integer). */
  age: number;
  /** Identifier of the client's site. */
  idSite: number;
}

/**
 * User account with its specialized profile.
 *
 * @remarks
 * The role decides which profile is present: `trainer` has `trainerProfile`,
 * `client` has `clientProfile` and `administrator` has none.
 */
export interface UserAccount {
  /** Unique account identifier. */
  id: number;
  /** Full name (`app_user.name`, at most {@link USER_NAME_MAX_LENGTH} characters). */
  name: string;
  /** Unique email (U-1). */
  email: string;
  /** Persisted role of the account. */
  role: UserRole;
  /** Account status. */
  status: AccountStatus;
  /** Trainer profile, only when the role is `trainer`. */
  trainerProfile?: TrainerProfile;
  /** Client profile, only when the role is `client`. */
  clientProfile?: ClientProfile;
}

/**
 * Longest full name the database accepts (`app_user.name VARCHAR(150)`).
 *
 * @remarks
 * The backend schema only checks that the name is not empty, so a longer name
 * would fail in the database. The form stops it first.
 */
export const USER_NAME_MAX_LENGTH = 150;

/**
 * Data to create a new user account.
 */
export interface CreateUserInput {
  /** Full name (trimmed before sending). */
  name: string;
  /** Email (normalized to lowercase). */
  email: string;
  /** Account role. */
  role: UserRole;
  /** Trainer's specialty (only when the role is `trainer`). */
  specialty?: string;
  /** Client's age (only when the role is `client`). */
  age?: number;
  /** Identifier of the client's site (only when the role is `client`). */
  idSite?: number;
  /** Plain-text password (the backend stores a hash). */
  password: string;
}

/**
 * Field errors of the user form.
 */
export interface UserFormFieldErrors {
  name?: string;
  email?: string;
  password?: string;
  role?: string;
  specialty?: string;
  age?: string;
  idSite?: string;
}

/**
 * Editable data of an existing account. Every field is optional.
 *
 * @remarks
 * Profiles travel whole, as the backend expects them: a client profile always
 * carries both age and site. Send only the profile of the account's role.
 */
export interface UpdateUserInput {
  /** New full name (trimmed before sending). */
  name?: string;
  /** New account status (`active` or `inactive`). */
  status?: AccountStatus;
  /** New password, set by an administrator when the person forgot theirs. */
  password?: string;
  /** New trainer profile (trainer accounts only). */
  trainerProfile?: TrainerProfile;
  /** New client profile (client accounts only). */
  clientProfile?: ClientProfile;
}

/**
 * Error answered by the users API.
 *
 * @remarks
 * `code` is stable, so the frontend can pick the right text without depending
 * on the backend's wording (for example, `duplicateEmail`).
 */
export interface UserApiError {
  /** Stable error code. */
  code: 'duplicateEmail' | 'notFound' | 'forbidden' | 'invalidInput' | 'server';
  /** Text for the user, in Spanish (from `messages.ts`). */
  message: string;
  /** Field the error refers to, when there is one. */
  field?: string;
}

/**
 * Result of a users API operation.
 *
 * @remarks
 * A result either succeeds (`ok`) or fails (`error`), never both.
 */
export type UserApiResult<T> = { ok: true; data: T } | { ok: false; error: UserApiError };

/**
 * Trainer or client offered in a select.
 *
 * @remarks
 * Shared by the admin screens that pick a person (program access, routine
 * assignment). The email tells apart people with the same name.
 */
export interface PersonOption {
  /** User identifier (also the trainer or client id). */
  id: string;
  /** Display name. */
  name: string;
  /** Email, to tell apart people with the same name. */
  email: string;
}
