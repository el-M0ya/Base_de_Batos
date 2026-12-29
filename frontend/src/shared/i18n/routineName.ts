import { messages } from './messages';

/**
 * Suffix the backend appends, in Spanish, to the routine created by an
 * adjustment (`resolve_adjustment_composition.py`).
 */
const ADJUSTED_SUFFIX = ' (ajustada)';

/**
 * Display name of a routine.
 *
 * @remarks
 * The trainer names every routine when generating it (backend issue #241).
 * Until the backend sends `name`, or when it arrives blank, the routine is
 * shown as "Rutina #id" so it is never left without a label. The "(ajustada)"
 * suffix of adjusted routines is shown in the interface language.
 *
 * @param name - Name as the backend sends it, if any.
 * @param routineId - Routine identifier, for the fallback.
 * @returns The trimmed name, or "Rutina #id".
 */
export function routineName(name: string | null | undefined, routineId: string | number): string {
  const trimmed = name?.trim() ?? '';
  if (trimmed === '') return messages.routineName.fallback(String(routineId));
  if (trimmed.endsWith(ADJUSTED_SUFFIX)) {
    return messages.routineName.adjusted(trimmed.slice(0, -ADJUSTED_SUFFIX.length));
  }
  return trimmed;
}
