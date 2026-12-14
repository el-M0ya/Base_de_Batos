import { httpClient } from './httpClient';
import type { AccountName, AccountNamesApi } from '../types/accountName';

/** One row of `GET /users/names` (proposed backend contract). */
export interface RawAccountName {
  id_user: number;
  name: string;
  role: string;
}

/**
 * Real HTTP implementation of the account name lookup.
 *
 * @remarks
 * Targets the proposed `GET /users/names?ids=4,10` endpoint (backend issue
 * "Let any signed-in user read account names"). Until it exists the request
 * fails and screens keep showing "Entrenador #id".
 */
export const accountNamesApi: AccountNamesApi = {
  /** Resolves the names of the given account ids in one request. */
  async listNames(ids: readonly number[]): Promise<AccountName[]> {
    const rows = await httpClient.get<RawAccountName[]>('/users/names', {
      params: { ids: ids.join(',') },
    });
    return rows.map((row) => ({ id: row.id_user, name: row.name }));
  },
};
