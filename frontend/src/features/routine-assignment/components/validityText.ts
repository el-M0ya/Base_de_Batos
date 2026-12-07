import { formatDate } from '../../../shared/i18n/formatDate';
import { messages } from '../../../shared/i18n/messages';

const t = messages.routineAssignment.validity;

/**
 * Writes an assignment's period, e.g. "25 nov 2026 – 31 dic 2027" or "Desde 25 nov 2026".
 *
 * @param startDate - First day, as `YYYY-MM-DD`.
 * @param endDate - Last day as `YYYY-MM-DD`, or `null` when it has no end.
 * @returns The period for the "Vigencia" column and the phone cards.
 */
export function validityText(startDate: string, endDate: string | null): string {
  const start = formatDate(startDate);
  return endDate === null ? t.openEnded(start) : t.range(start, formatDate(endDate));
}
