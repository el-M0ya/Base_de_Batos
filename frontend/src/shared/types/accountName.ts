/**
 * Display name of an account, used to show people instead of bare ids
 * ("Laura Pérez" instead of "Entrenador #10").
 */
export interface AccountName {
  /** Account id (`app_user.id_user`; trainer and client ids are the same id). */
  id: number;
  /** Full name of the account. */
  name: string;
}

/** Contract of the account name lookup. */
export interface AccountNamesApi {
  /**
   * Resolves the names of the given accounts.
   *
   * @remarks
   * Ids the caller may not see, or that do not exist, are left out, so callers
   * keep their "Entrenador #id" fallback.
   */
  listNames(ids: readonly number[]): Promise<AccountName[]>;
}
