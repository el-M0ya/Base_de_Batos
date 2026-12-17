import type { AdjustmentCohortComparison } from '../api/types';

/** Fields the user can sort the site-program cards by (RF-45). */
export type AdjustmentSortKey = 'difference' | 'siteName' | 'programName';

/** One option of the site or program select. */
export interface FilterOption {
  value: string;
  label: string;
}

/** Site and program filter; `''` means "all". */
export interface AdjustmentFilter {
  siteId: string;
  programId: string;
}

/** One row of the PDF table. */
export interface AdjustmentPdfRow {
  site: string;
  program: string;
  clients: number;
  cohort: string;
  siteAverage: string;
  difference: string;
}

/**
 * Cohort completion minus the site average, in whole percentage points.
 *
 * @returns `null` when either rate is missing.
 */
export function differenceInPoints(row: AdjustmentCohortComparison): number | null {
  if (row.adjustmentCohortCompletionRate === null || row.siteAverageCompletionRate === null) {
    return null;
  }
  return Math.round((row.adjustmentCohortCompletionRate - row.siteAverageCompletionRate) * 100);
}

/** Distinct sites or programs of the rows, sorted by name. */
export function filterOptions(
  rows: readonly AdjustmentCohortComparison[],
  pick: (row: AdjustmentCohortComparison) => [number, string],
): FilterOption[] {
  const labels = new Map(rows.map(pick));
  return [...labels]
    .map(([id, label]) => ({ value: String(id), label }))
    .sort((a, b) => a.label.localeCompare(b.label, 'es'));
}

/** Rows that match the site and program filter. */
export function filterComparisons(
  rows: readonly AdjustmentCohortComparison[],
  filter: AdjustmentFilter,
): AdjustmentCohortComparison[] {
  return rows.filter(
    (row) =>
      (filter.siteId === '' || String(row.siteId) === filter.siteId) &&
      (filter.programId === '' || String(row.programId) === filter.programId),
  );
}

/**
 * Sorts the cards. By difference, pairs without one always go last; ties
 * fall back to site and then program.
 */
export function sortComparisons(
  rows: readonly AdjustmentCohortComparison[],
  key: AdjustmentSortKey,
  direction: 'asc' | 'desc',
): AdjustmentCohortComparison[] {
  const sign = direction === 'asc' ? 1 : -1;
  const byPlace = (a: AdjustmentCohortComparison, b: AdjustmentCohortComparison) =>
    a.siteName.localeCompare(b.siteName, 'es') || a.programName.localeCompare(b.programName, 'es');
  return [...rows].sort((a, b) => {
    if (key === 'siteName') return sign * byPlace(a, b);
    if (key === 'programName') {
      return sign * a.programName.localeCompare(b.programName, 'es') || byPlace(a, b);
    }
    const left = differenceInPoints(a);
    const right = differenceInPoints(b);
    if (left === null || right === null) {
      return (left === null ? 1 : 0) - (right === null ? 1 : 0) || byPlace(a, b);
    }
    return sign * (left - right) || byPlace(a, b);
  });
}

/**
 * PDF table in the on-screen order.
 *
 * @param texts - Percent formatter and the difference text.
 */
export function toAdjustmentPdfRows(
  rows: readonly AdjustmentCohortComparison[],
  texts: {
    percent: (value: number | null) => string;
    difference: (points: number | null) => string;
  },
): AdjustmentPdfRow[] {
  return rows.map((row) => ({
    site: row.siteName,
    program: row.programName,
    clients: row.adjustmentClientCount,
    cohort: texts.percent(row.adjustmentCohortCompletionRate),
    siteAverage: texts.percent(row.siteAverageCompletionRate),
    difference: texts.difference(differenceInPoints(row)),
  }));
}
