import type { AdjustmentRequest } from '../api/types';

/**
 * Orders requests from the newest to the oldest request date.
 *
 * @remarks
 * Both screens read the requests as a history, so the latest one comes
 * first. Dates are `YYYY-MM-DD`, so comparing the strings is enough. Requests
 * of the same day keep the API's order.
 *
 * @param requests - Requests to order; the array is not changed.
 * @returns A new array, newest first.
 */
export function newestFirst(requests: readonly AdjustmentRequest[]): AdjustmentRequest[] {
  return [...requests].sort((a, b) => b.requestDate.localeCompare(a.requestDate));
}
