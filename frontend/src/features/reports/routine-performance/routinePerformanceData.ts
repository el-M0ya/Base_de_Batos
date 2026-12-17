import { formatPercent } from '../../../shared/i18n/formatPercent';
import type { RoutineOption, RoutinePerformanceRow } from '../api/types';

/** Completion rates from this fraction up use the success color. */
export const COMPLETION_SUCCESS_FROM = 0.8;
/** Completion rates from this fraction up (and below success) use the warning color. */
export const COMPLETION_WARNING_FROM = 0.5;

/** Badge and bar color of a completion rate. */
export type CompletionTone = 'success' | 'warning' | 'error';

/**
 * Returns the color of a completion rate: success from 80 %, warning from
 * 50 %, error below.
 *
 * @param rate - Completion fraction from 0 to 1.
 */
export function getRoutineCompletionTone(rate: number): CompletionTone {
  if (rate >= COMPLETION_SUCCESS_FROM) return 'success';
  if (rate >= COMPLETION_WARNING_FROM) return 'warning';
  return 'error';
}

/** One client of the routine; the backend's "no assignments" row is left out. */
export interface ClientPerformance {
  clientId: number;
  clientName: string;
  sessionCount: number;
  completedSessionCount: number;
  /** Completion fraction from 0 to 1, or `null` when the client has no sessions. */
  completionRate: number | null;
}

/** Sort keys offered by REP-04 (RF-45). */
export type ClientSortKey =
  'completionRate' | 'clientName' | 'sessionCount' | 'completedSessionCount';

/** Numbers shown in the four summary tiles. */
export interface RoutinePerformanceSummary {
  clients: number;
  sessions: number;
  /** Mean completion of the clients with sessions, or `null` when nobody has sessions. */
  averageRate: number | null;
  withoutSessions: number;
}

/** Row of the PDF table, already formatted. */
export interface RoutinePerformancePdfRow {
  client: string;
  sessions: number;
  completed: number;
  completion: string;
}

/**
 * Keeps the approved routines (the only ones assigned to clients), newest first.
 *
 * @param options - Routine options of one program.
 */
export function approvedRoutineOptions(options: readonly RoutineOption[]): RoutineOption[] {
  return options
    .filter((option) => option.status === 'APPROVED')
    .sort((a, b) => b.creationDate.localeCompare(a.creationDate) || b.routineId - a.routineId);
}

/**
 * Turns the backend rows into clients. A routine without assignments comes as
 * one row with a `null` client: it only carries the routine's exercises.
 *
 * @param rows - REP-04 rows of one routine.
 */
export function toClientPerformances(rows: readonly RoutinePerformanceRow[]): ClientPerformance[] {
  return rows.flatMap((row) =>
    row.clientId === null
      ? []
      : [
          {
            clientId: row.clientId,
            clientName: row.clientName ?? '',
            sessionCount: row.sessionCount,
            completedSessionCount: row.completedSessionCount,
            completionRate: row.sessionCount > 0 ? row.completionRate : null,
          },
        ],
  );
}

/**
 * Exercise names of the routine, taken from any row (they are the same in all).
 *
 * @param rows - REP-04 rows of one routine.
 */
export function routineExerciseNames(rows: readonly RoutinePerformanceRow[]): string[] {
  return rows[0]?.exerciseNames ?? [];
}

/**
 * Mean completion of the clients that have sessions.
 *
 * @param clients - Clients of the routine.
 * @returns The mean fraction, or `null` when nobody has sessions.
 */
export function averageCompletion(clients: readonly ClientPerformance[]): number | null {
  const rates = clients.flatMap((client) =>
    client.completionRate === null ? [] : [client.completionRate],
  );
  if (rates.length === 0) return null;
  return rates.reduce((sum, rate) => sum + rate, 0) / rates.length;
}

/**
 * Numbers of the summary tiles.
 *
 * @param clients - Clients of the routine.
 */
export function summarizePerformance(
  clients: readonly ClientPerformance[],
): RoutinePerformanceSummary {
  return {
    clients: clients.length,
    sessions: clients.reduce((sum, client) => sum + client.sessionCount, 0),
    averageRate: averageCompletion(clients),
    withoutSessions: clients.filter((client) => client.sessionCount === 0).length,
  };
}

/**
 * Sorts the clients. Clients without sessions always go last, whatever the
 * key and direction; ties keep the client name order.
 *
 * @param clients - Clients of the routine.
 * @param key - Sort key.
 * @param direction - `desc` for highest (or Z) first.
 */
export function sortClientPerformances(
  clients: readonly ClientPerformance[],
  key: ClientSortKey,
  direction: 'asc' | 'desc',
): ClientPerformance[] {
  const sign = direction === 'asc' ? 1 : -1;
  const byName = (a: ClientPerformance, b: ClientPerformance) =>
    a.clientName.localeCompare(b.clientName, 'es', { sensitivity: 'base' });
  return [...clients].sort((a, b) => {
    const aEmpty = a.sessionCount === 0;
    const bEmpty = b.sessionCount === 0;
    if (aEmpty !== bEmpty) return aEmpty ? 1 : -1;
    if (key === 'clientName') return sign * byName(a, b);
    const difference = (a[key] ?? 0) - (b[key] ?? 0);
    return sign * difference || byName(a, b);
  });
}

/**
 * Clients drawn in the comparison chart: only those with sessions, highest first.
 *
 * @param clients - Clients of the routine.
 */
export function comparisonClients(clients: readonly ClientPerformance[]): ClientPerformance[] {
  return sortClientPerformances(
    clients.filter((client) => client.completionRate !== null),
    'completionRate',
    'desc',
  );
}

/**
 * PDF rows in the order shown on screen.
 *
 * @param clients - Sorted clients.
 * @param noSessions - Text for clients without sessions.
 */
export function toPdfRows(
  clients: readonly ClientPerformance[],
  noSessions: string,
): RoutinePerformancePdfRow[] {
  return clients.map((client) => ({
    client: client.clientName,
    sessions: client.sessionCount,
    completed: client.completedSessionCount,
    completion: client.completionRate === null ? noSessions : formatPercent(client.completionRate),
  }));
}
