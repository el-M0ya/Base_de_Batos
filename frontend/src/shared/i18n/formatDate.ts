import { intlLocale } from './locale';

/**
 * Formatter for calendar dates in the interface language (e.g. "28 nov 2026"
 * or "Nov 28, 2026").
 *
 * @remarks
 * Created once and reused: building an `Intl.DateTimeFormat` is relatively
 * costly. `timeZone: 'UTC'` matters: the backend sends dates as `YYYY-MM-DD`,
 * which JavaScript reads as UTC midnight; formatting in local time would show
 * the previous day in time zones behind UTC, such as Cuba's.
 */
const dateFormatter = new Intl.DateTimeFormat(intlLocale, { dateStyle: 'medium', timeZone: 'UTC' });

/**
 * Formats a `YYYY-MM-DD` date for display.
 *
 * @param value - Date as sent by the backend.
 * @returns The formatted date, or the original value when it is not a valid date.
 */
export function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : dateFormatter.format(date);
}
