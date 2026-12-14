import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { messages } from '../../../shared/i18n/messages';
import type { UserAccount } from '../../../shared/types/users';
import { getApiErrorMessage } from './apiErrorMessage';
import { getUsersApi } from './usersApiSelector';

/**
 * Loads every user account with TanStack Query (read only).
 *
 * @remarks
 * `useUsers` keeps its own state because it also creates and edits accounts;
 * the dashboard only needs the list, with the cache and `refetch` of a query.
 * The users API answers with a result object instead of throwing, so a failed
 * result is turned into an error here for the query to report it.
 *
 * @returns TanStack Query state for the account list.
 */
export function useUserList(): UseQueryResult<UserAccount[], Error> {
  return useQuery({
    queryKey: ['users', 'list'],
    queryFn: async () => {
      const result = await getUsersApi().listUsers();
      if (!result.ok) {
        throw new Error(getApiErrorMessage(result) ?? messages.users.errors.loadFailed);
      }
      return result.data;
    },
  });
}
