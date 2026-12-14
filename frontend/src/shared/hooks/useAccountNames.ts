import { useQuery } from '@tanstack/react-query';
import { getAccountNamesApi } from '../api/accountNamesApiSelector';

const NO_NAMES: ReadonlyMap<number, string> = new Map();

/**
 * Resolves the names of the accounts shown on a screen in one cached request.
 *
 * @remarks
 * Returns an empty map while loading or when the lookup fails (for example,
 * before the backend endpoint exists): callers always keep an "Entrenador #id"
 * fallback, so a missing name never blocks the screen. No retries, for the
 * same reason.
 *
 * @param ids - Account ids to resolve; duplicates and order do not matter.
 * @returns Names by account id.
 */
export function useAccountNames(ids: readonly number[]): ReadonlyMap<number, string> {
  const uniqueIds = [...new Set(ids)].sort((first, second) => first - second);
  const query = useQuery({
    queryKey: ['account-names', uniqueIds],
    enabled: uniqueIds.length > 0,
    retry: false,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const names = await getAccountNamesApi().listNames(uniqueIds);
      return new Map(names.map((account) => [account.id, account.name]));
    },
  });
  return query.data ?? NO_NAMES;
}
