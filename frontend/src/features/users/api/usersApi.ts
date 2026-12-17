import { ApiError } from '../../../shared/api/apiError';
import { httpClient } from '../../../shared/api/httpClient';
import { messages } from '../../../shared/i18n/messages';
import type {
  CreateUserInput,
  UpdateUserInput,
  UserAccount,
  UserApiError,
  UserApiResult,
  UserRole,
} from '../../../shared/types/users';
import type { UsersApi } from './types';

/** Administrator-only endpoints for accounts (`backend/app/adapters/routers/user_router.py`). */
const USERS_ENDPOINT = '/users';

/** `UserResponse` as the backend sends it. */
interface RawUser {
  id_user: number;
  name: string;
  email: string;
  /** `ADMIN`, `TRAINER` or `CLIENT`. */
  role: string;
  active: boolean;
  created_at: string | null;
  trainer?: { id_trainer: number; specialty: string } | null;
  client?: { id_client: number; age: number; id_site: number } | null;
}

/** Body of `POST /users` (`CreateUserRequest`). */
interface RawCreateUser {
  name: string;
  email: string;
  password: string;
  role: string;
  trainer?: { specialty: string };
  client?: { age: number | undefined; id_site: number | undefined };
}

/** Body of `PATCH /users/{id}` (`UpdateUserRequest`): only the fields that change. */
interface RawUpdateUser {
  name?: string;
  active?: boolean;
  password?: string;
  trainer?: { specialty: string };
  client?: { age: number; id_site: number };
}

/** Backend role of each frontend role. */
const BACKEND_ROLE: Record<UserRole, string> = {
  administrator: 'ADMIN',
  trainer: 'TRAINER',
  client: 'CLIENT',
};

/** Frontend role of each backend role. */
const FRONTEND_ROLE: Readonly<Record<string, UserRole>> = {
  ADMIN: 'administrator',
  TRAINER: 'trainer',
  CLIENT: 'client',
};

/** Specialty the backend stores when a trainer is created without one. */
const DEFAULT_SPECIALTY = 'GENERAL';

/** Operation that failed, to pick the fallback text. */
type UsersAction = 'load' | 'create' | 'update' | 'deactivate' | 'reactivate';

/** Text shown when an operation fails for an unexpected reason. */
const FALLBACK_MESSAGE: Record<UsersAction, string> = {
  load: messages.users.errors.loadFailed,
  create: messages.users.errors.createFailed,
  update: messages.users.errors.updateFailed,
  deactivate: messages.users.errors.deactivateFailed,
  reactivate: messages.users.errors.reactivateFailed,
};

/**
 * Maps a backend account to the frontend shape.
 *
 * @throws Error when the backend sends a role the frontend does not know.
 */
function toUserAccount(raw: RawUser): UserAccount {
  const role = FRONTEND_ROLE[raw.role.toUpperCase()];
  if (role === undefined) {
    throw new Error(`Unknown user role: ${raw.role}`);
  }
  const account: UserAccount = {
    id: raw.id_user,
    name: raw.name,
    email: raw.email,
    role,
    status: raw.active ? 'active' : 'inactive',
  };
  if (raw.trainer) {
    account.trainerProfile = { specialty: raw.trainer.specialty };
  }
  if (raw.client) {
    account.clientProfile = { age: raw.client.age, idSite: raw.client.id_site };
  }
  return account;
}

/** Builds the create body; only the profile of the chosen role is sent. */
function toCreateBody(input: CreateUserInput): RawCreateUser {
  const body: RawCreateUser = {
    name: input.name.trim(),
    email: input.email.trim().toLowerCase(),
    password: input.password,
    role: BACKEND_ROLE[input.role],
  };
  if (input.role === 'trainer') {
    // Without a trainer profile the backend would create a trainer with no trainer row.
    body.trainer = { specialty: input.specialty?.trim() || DEFAULT_SPECIALTY };
  }
  if (input.role === 'client') {
    body.client = { age: input.age, id_site: input.idSite };
  }
  return body;
}

/** Builds the update body with only the fields present in the input. */
function toUpdateBody(input: UpdateUserInput): RawUpdateUser {
  const body: RawUpdateUser = {};
  if (input.name !== undefined) {
    body.name = input.name.trim();
  }
  if (input.status !== undefined) {
    body.active = input.status === 'active';
  }
  if (input.password !== undefined) {
    body.password = input.password;
  }
  if (input.trainerProfile !== undefined) {
    body.trainer = { specialty: input.trainerProfile.specialty };
  }
  if (input.clientProfile !== undefined) {
    body.client = { age: input.clientProfile.age, id_site: input.clientProfile.idSite };
  }
  return body;
}

/**
 * Turns a failed request into a users API error with a Spanish text.
 *
 * @remarks
 * The backend answers plain FastAPI errors (`detail`, no stable code), so the
 * HTTP status decides the code. A 409 when creating can only be a taken email.
 * A network failure keeps the shared client's text ("check your connection").
 *
 * @param error - What the request threw.
 * @param action - Operation that failed.
 * @param email - Email being created, for the duplicate email text.
 */
function toUserApiError(error: unknown, action: UsersAction, email?: string): UserApiError {
  if (!(error instanceof ApiError)) {
    return { code: 'server', message: FALLBACK_MESSAGE[action] };
  }
  if (error.isNetworkError()) {
    return { code: 'server', message: error.message };
  }
  if (error.status === 403) {
    return { code: 'forbidden', message: messages.users.errors.forbidden };
  }
  if (error.status === 404) {
    return { code: 'notFound', message: messages.users.errors.notFound };
  }
  if (error.status === 409 && action === 'create' && email !== undefined) {
    return {
      code: 'duplicateEmail',
      message: messages.users.errors.duplicateEmail(email),
      field: 'email',
    };
  }
  if (error.status === 400 || error.status === 409 || error.status === 422) {
    return { code: 'invalidInput', message: messages.users.errors.invalidInput };
  }
  return { code: 'server', message: FALLBACK_MESSAGE[action] };
}

/**
 * Runs a request and wraps its outcome in a {@link UserApiResult}.
 *
 * @param action - Operation, for the error text.
 * @param run - The request.
 * @param email - Email being created, for the duplicate email text.
 */
async function attempt<T>(
  action: UsersAction,
  run: () => Promise<T>,
  email?: string,
): Promise<UserApiResult<T>> {
  try {
    return { ok: true, data: await run() };
  } catch (error) {
    return { ok: false, error: toUserApiError(error, action, email) };
  }
}

/**
 * Real HTTP implementation of the users API (`/api/v1/users`, administrators only).
 *
 * @remarks
 * Maps `UserResponse` to {@link UserAccount}: uppercase roles to frontend
 * roles, `active` to `status`, and the nested `trainer`/`client` profiles.
 */
export const usersApi: UsersApi = {
  /** Lists every account with `GET /users`. */
  listUsers(): Promise<UserApiResult<UserAccount[]>> {
    return attempt('load', async () => {
      const raw = await httpClient.get<RawUser[]>(USERS_ENDPOINT);
      return raw.map(toUserAccount);
    });
  },

  /** Creates an account with `POST /users`. */
  createUser(input: CreateUserInput): Promise<UserApiResult<UserAccount>> {
    const body = toCreateBody(input);
    return attempt(
      'create',
      async () => toUserAccount(await httpClient.post<RawUser>(USERS_ENDPOINT, body)),
      body.email,
    );
  },

  /** Changes the given fields with `PATCH /users/{id}`. */
  updateUser(id: number, input: UpdateUserInput): Promise<UserApiResult<UserAccount>> {
    return attempt('update', async () =>
      toUserAccount(
        await httpClient.patch<RawUser>(`${USERS_ENDPOINT}/${id}`, toUpdateBody(input)),
      ),
    );
  },

  /** Deactivates the account with `DELETE /users/{id}` (soft delete). */
  deactivateUser(id: number): Promise<UserApiResult<void>> {
    return attempt('deactivate', async () => {
      await httpClient.delete<RawUser>(`${USERS_ENDPOINT}/${id}`);
    });
  },

  /** Reactivates the account with `PATCH /users/{id}/activate`. */
  reactivateUser(id: number): Promise<UserApiResult<UserAccount>> {
    return attempt('reactivate', async () =>
      toUserAccount(await httpClient.patch<RawUser>(`${USERS_ENDPOINT}/${id}/activate`)),
    );
  },
};
