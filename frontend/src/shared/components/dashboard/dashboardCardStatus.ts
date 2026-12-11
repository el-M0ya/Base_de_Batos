import type { DashboardCardStatus } from './DashboardCard';

/** The part of a TanStack Query result that decides what a card shows. */
interface QueryState {
  isPending: boolean;
  isError: boolean;
}

/**
 * Turns one or more query states into the status of a `DashboardCard`.
 *
 * @remarks
 * With several queries (a card that joins two lists), any error shows the
 * error state, and the card waits until every query has data.
 *
 * @param queries - States of the queries the card depends on.
 * @returns `error`, `loading` or `ready`.
 */
export function dashboardCardStatus(...queries: QueryState[]): DashboardCardStatus {
  if (queries.some((query) => query.isError)) return 'error';
  if (queries.some((query) => query.isPending)) return 'loading';
  return 'ready';
}
