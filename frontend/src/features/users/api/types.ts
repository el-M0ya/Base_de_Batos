import type {
  CreateUserInput,
  UpdateUserInput,
  UserAccount,
  UserApiResult,
} from '../../../shared/types/users';

/**
 * Contract of the users API (E4-06), shared by the real and mock adapters.
 *
 * @remarks
 * Every operation answers with a {@link UserApiResult} instead of throwing,
 * so the screens read `ok` and show `error.message`. The domain types live in
 * `shared/types/users.ts` because other features use some of them.
 */
export interface UsersApi {
  /** Lists every account, active or not. */
  listUsers(): Promise<UserApiResult<UserAccount[]>>;
  /** Creates an account. Fails with `duplicateEmail` when the email is taken. */
  createUser(input: CreateUserInput): Promise<UserApiResult<UserAccount>>;
  /** Changes the given fields of an existing account. */
  updateUser(id: number, input: UpdateUserInput): Promise<UserApiResult<UserAccount>>;
  /** Deactivates an account (soft delete). */
  deactivateUser(id: number): Promise<UserApiResult<void>>;
  /** Lets a deactivated account sign in again. */
  reactivateUser(id: number): Promise<UserApiResult<UserAccount>>;
}
