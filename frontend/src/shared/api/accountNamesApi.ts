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
 * #223). Until it exists the request fails and screens keep showing
 * "Entrenador #id".
 */
export const accountNamesApi: AccountNamesApi = {
  /** Resolves the names of the given account ids in bounded batches. */
  async listNames(ids: readonly number[]): Promise<AccountName[]> {
    const result: AccountName[] = [];
    for (let start = 0; start < ids.length; start += 50) {
      const rows = await httpClient.get<RawAccountName[]>('/users/names', {
        params: { ids: ids.slice(start, start + 50).join(',') },
      });
      result.push(...rows.map((row) => ({ id: row.id_user, name: row.name })));
    }
    return result;
  },
};
