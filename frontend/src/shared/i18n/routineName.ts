import { messages } from './messages';

/**
 * Display name of a routine.
 *
 * @remarks
 * The trainer names every routine when generating it (backend issue #241).
 * Until the backend sends `name`, or when it arrives blank, the routine is
 * shown as "Rutina #id" so it is never left without a label.
 *
 * @param name - Name as the backend sends it, if any.
 * @param routineId - Routine identifier, for the fallback.
 * @returns The trimmed name, or "Rutina #id".
 */
export function routineName(name: string | null | undefined, routineId: string | number): string {
  const trimmed = name?.trim() ?? '';
  return trimmed === '' ? messages.routineName.fallback(String(routineId)) : trimmed;
}
