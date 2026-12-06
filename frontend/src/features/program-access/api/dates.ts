/** Shape of a `YYYY-MM-DD` date. */
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Returns whether a string is a real calendar date in `YYYY-MM-DD` format.
 *
 * @remarks
 * The round trip through `Date` rejects impossible days such as `2026-02-30`,
 * which the regular expression alone would accept.
 *
 * @param value - Text to check.
 */
export function isIsoDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

/**
 * Today's local date as `YYYY-MM-DD`.
 *
 * @remarks
 * Uses the local calendar day on purpose: `toISOString()` is in UTC and would
 * already return tomorrow during the evening in Cuba (UTC-5).
 *
 * @param now - Current moment; tests pass a fixed one.
 */
export function todayIsoDate(now: Date = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}
