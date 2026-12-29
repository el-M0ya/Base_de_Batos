import type { Rep02Result } from '../api/types';
import type { ChoiceChipOption } from '../../../shared/components/forms/ChoiceChips';
import { sortRows } from '../../../shared/components/DataTable/sortRows';
import { messages } from '../../../shared/i18n/messages';

/** Intensity levels as they come from the API. */
export type IntensityLevel = 'LOW' | 'MEDIUM' | 'HIGH';

/** Row with an assigned rank number (1-based). */
export interface RankedExerciseUsageRow extends Rep02Result {
  rank: number;
}

/** Totals for the distribution panel, computed from the visible rows. */
export interface ExerciseUsageTotals {
  byIntensity: Record<IntensityLevel, number>;
  byMuscleGroup: Record<number, { name: string; count: number }>;
  grandTotal: number;
}

/** Percentages (0-100) for the distribution panel. */
export interface ExerciseUsagePercentages {
  byIntensity: Record<IntensityLevel, number>;
  byMuscleGroup: Record<number, number>;
}

/** Complete computed result for the exercise usage report. */
export interface ExerciseUsageComputed {
  /** Rows sorted by the current sort option, with rank numbers assigned. */
  rankedRows: RankedExerciseUsageRow[];
  /** Aggregated totals for the distribution panel. */
  totals: ExerciseUsageTotals;
  /** Percentages derived from totals (shares of grandTotal). */
  percentages: ExerciseUsagePercentages;
  /** Options for the muscle group ChoiceChips filter, with counters. */
  muscleGroupChips: ChoiceChipOption[];
  /** Rows ready for PDF export (same order and filter as screen). */
  pdfRows: PdfExportRow[];
}

/** Row format for PDF export. */
export interface PdfExportRow {
  rank: number;
  exerciseName: string;
  muscleGroupName: string;
  routineIntensity: string;
  usageCount: number;
}

/** Sort options available for the report (RF-45). */
export type ExerciseUsageSortAccessor =
  'usageCount' | 'exerciseName' | 'muscleGroupName' | 'routineIntensity';

/** Active sort of the ranking: field and direction. */
export interface ExerciseUsageSort {
  accessor: ExerciseUsageSortAccessor;
  direction: 'asc' | 'desc';
}

/** Default sort: most used first. */
export const DEFAULT_SORT: ExerciseUsageSort = {
  accessor: 'usageCount',
  direction: 'desc',
};

/** Maximum number of muscle groups to show individually before grouping as "Otros". */
const MAX_MUSCLE_GROUPS = 6;

/** Label for the "Otros" group. */
const OTROS_LABEL = messages.reports.rep02.otherMuscleGroups;

/** Sort order for intensity levels: LOW < MEDIUM < HIGH. */
const INTENSITY_SORT_ORDER: Record<IntensityLevel, number> = {
  LOW: 1,
  MEDIUM: 2,
  HIGH: 3,
};

/**
 * Normalizes an intensity string to one of the three canonical levels.
 * The API returns strings like "LOW", "MEDIUM", "HIGH" but we guard
 * against unexpected values.
 */
function normalizeIntensity(intensity: string): IntensityLevel {
  const upper = intensity.toUpperCase();
  if (upper === 'LOW' || upper === 'MEDIUM' || upper === 'HIGH') {
    return upper;
  }
  // Fallback: treat unknown as MEDIUM
  return 'MEDIUM';
}

/**
 * Returns the sort key for an intensity string, used for custom sorting
 * in the order LOW < MEDIUM < HIGH.
 */
function getIntensitySortKey(intensity: string): number {
  const normalized = normalizeIntensity(intensity);
  return INTENSITY_SORT_ORDER[normalized];
}

/**
 * Computes aggregated totals from the filtered rows.
 */
function computeTotals(rows: readonly RankedExerciseUsageRow[]): ExerciseUsageTotals {
  const byIntensity: Record<IntensityLevel, number> = {
    LOW: 0,
    MEDIUM: 0,
    HIGH: 0,
  };
  const byMuscleGroup: Record<number, { name: string; count: number }> = {};

  for (const row of rows) {
    const intensity = normalizeIntensity(row.routineIntensity);
    byIntensity[intensity] += row.usageCount;

    const mgId = row.idMuscleGroup;
    if (byMuscleGroup[mgId] === undefined) {
      byMuscleGroup[mgId] = { name: row.muscleGroupName, count: 0 };
    }
    byMuscleGroup[mgId].count += row.usageCount;
  }

  const grandTotal = rows.reduce((sum, row) => sum + row.usageCount, 0);

  return { byIntensity, byMuscleGroup, grandTotal };
}

/**
 * Computes percentages (0-100) from totals.
 */
function computePercentages(totals: ExerciseUsageTotals): ExerciseUsagePercentages {
  const { byIntensity, byMuscleGroup, grandTotal } = totals;

  const byIntensityPct: Record<IntensityLevel, number> = {
    LOW: 0,
    MEDIUM: 0,
    HIGH: 0,
  };
  const byMuscleGroupPct: Record<number, number> = {};

  if (grandTotal > 0) {
    for (const intensity of ['LOW', 'MEDIUM', 'HIGH'] as IntensityLevel[]) {
      byIntensityPct[intensity] = Math.round((byIntensity[intensity] / grandTotal) * 100);
    }
    for (const [mgId, { count }] of Object.entries(byMuscleGroup)) {
      byMuscleGroupPct[Number(mgId)] = Math.round((count / grandTotal) * 100);
    }
  }

  return { byIntensity: byIntensityPct, byMuscleGroup: byMuscleGroupPct };
}

/**
 * Builds the muscle group ChoiceChips options from the ranked rows.
 * Includes "Todos" (value: 'all') as the first option.
 * Chips are ordered by usage count descending (most used group first).
 */
function buildMuscleGroupChips(rows: readonly RankedExerciseUsageRow[]): ChoiceChipOption[] {
  const groupCounts = new Map<number, { name: string; count: number }>();

  for (const row of rows) {
    const existing = groupCounts.get(row.idMuscleGroup);
    if (existing === undefined) {
      groupCounts.set(row.idMuscleGroup, { name: row.muscleGroupName, count: row.usageCount });
    } else {
      existing.count += row.usageCount;
    }
  }

  // Sort groups by total count descending
  const sortedGroups = [...groupCounts.entries()].sort((a, b) => b[1].count - a[1].count);

  const chips: ChoiceChipOption[] = [
    {
      value: 'all',
      label: messages.reports.rep02.allMuscleGroups,
      count: rows.reduce((sum, r) => sum + r.usageCount, 0),
    },
  ];

  for (const [id, { name, count }] of sortedGroups) {
    chips.push({ value: String(id), label: name, count });
  }

  return chips;
}

/**
 * Filters rows by the selected muscle group.
 * 'all' means no filter.
 */
function filterByMuscleGroup(
  rows: readonly RankedExerciseUsageRow[],
  selectedMuscleGroup: string,
): RankedExerciseUsageRow[] {
  if (selectedMuscleGroup === 'all') {
    return [...rows];
  }
  const mgId = Number(selectedMuscleGroup);
  return rows.filter((row) => row.idMuscleGroup === mgId);
}

/**
 * Prepares the muscle group distribution for the panel, applying the
 * "Otros" grouping when there are more than MAX_MUSCLE_GROUPS.
 */
function prepareMuscleGroupDistribution(
  totals: ExerciseUsageTotals,
  percentages: ExerciseUsagePercentages,
): Array<{ id: number; name: string; count: number; percentage: number; isOthers: boolean }> {
  const { byMuscleGroup } = totals;
  const { byMuscleGroup: byMuscleGroupPct } = percentages;

  // Convert to array and sort by count descending
  const groups = Object.entries(byMuscleGroup)
    .map(([id, { name, count }]) => ({
      id: Number(id),
      name,
      count,
      percentage: byMuscleGroupPct[Number(id)] ?? 0,
      isOthers: false,
    }))
    .sort((a, b) => b.count - a.count);

  if (groups.length <= MAX_MUSCLE_GROUPS) {
    return groups;
  }

  // Group the tail into "Otros"
  const topGroups = groups.slice(0, MAX_MUSCLE_GROUPS);
  const otherGroups = groups.slice(MAX_MUSCLE_GROUPS);
  const otherCount = otherGroups.reduce((sum, g) => sum + g.count, 0);
  const otherPercentage = otherGroups.reduce((sum, g) => sum + g.percentage, 0);

  return [
    ...topGroups,
    {
      id: -1,
      name: OTROS_LABEL,
      count: otherCount,
      percentage: otherPercentage,
      isOthers: true,
    },
  ];
}

/**
 * Main entry point: computes everything needed for the exercise usage report
 * from the raw API rows and the current UI state (muscle group filter, sort).
 *
 * @param rows - Raw rows from the API (Rep02Result[])
 * @param selectedMuscleGroup - Value from ChoiceChips ('all' or muscle group id as string)
 * @param sort - Current sort option (accessor + direction)
 * @returns Complete computed data for rendering and PDF export
 */
export function computeExerciseUsage(
  rows: readonly Rep02Result[],
  selectedMuscleGroup: string,
  sort: ExerciseUsageSort,
): ExerciseUsageComputed {
  // 1. Apply muscle group filter first
  const filteredRows = filterByMuscleGroup(
    rows.map((r) => ({ ...r, rank: 0 })), // temporary rank, will be reassigned after sort
    selectedMuscleGroup,
  );

  // 2. Sort the filtered rows
  // For routineIntensity, use custom sort order (LOW < MEDIUM < HIGH)
  // For other fields, use the standard sortRows function
  let sortedRows: RankedExerciseUsageRow[];
  if (sort.accessor === 'routineIntensity') {
    function compareIntensity(a: RankedExerciseUsageRow, b: RankedExerciseUsageRow): number {
      const aKey = getIntensitySortKey(a.routineIntensity);
      const bKey = getIntensitySortKey(b.routineIntensity);
      if (aKey !== bKey) {
        return sort.direction === 'asc' ? aKey - bKey : bKey - aKey;
      }
      // Tie-breaker: stable sort by original index
      return 0;
    }

    // Stable sort with original index as tiebreaker
    sortedRows = filteredRows
      .map((row, index) => ({ row, index }))
      .sort((x, y) => compareIntensity(x.row, y.row) || x.index - y.index)
      .map(({ row }) => row);
  } else {
    sortedRows = sortRows(filteredRows, sort.accessor, sort.direction);
  }

  // 3. Assign rank numbers (1-based) after sorting
  const rankedRows: RankedExerciseUsageRow[] = sortedRows.map((row, index) => ({
    ...row,
    rank: index + 1,
  }));

  // 4. Compute totals from the ranked (filtered + sorted) rows
  const totals = computeTotals(rankedRows);

  // 5. Compute percentages
  const percentages = computePercentages(totals);

  // 6. Build muscle group chips from the original rows (before filter) so
  // the chips always show all groups available in the data, with counts
  // reflecting the full dataset for the selected program/date range.
  // Wait - the issue says: "Build the chips from the returned rows, not from the whole catalog."
  // And "muscle group ChoiceChips with counters... filters instantly without a new request"
  // This means chips should be built from the returned rows (after server filters),
  // but the counts on chips should be from the full returned rows (not filtered by chip).
  const muscleGroupChips = buildMuscleGroupChips(rows.map((r) => ({ ...r, rank: 0 })));

  // 7. Prepare PDF rows (same order and filter as screen)
  const pdfRows: PdfExportRow[] = rankedRows.map((row) => ({
    rank: row.rank,
    exerciseName: row.exerciseName,
    muscleGroupName: row.muscleGroupName,
    routineIntensity: row.routineIntensity,
    usageCount: row.usageCount,
  }));

  return {
    rankedRows,
    totals,
    percentages,
    muscleGroupChips,
    pdfRows,
  };
}

/**
 * Returns the muscle group distribution array ready for rendering
 * in the distribution panel (with "Otros" grouping applied).
 */
export function getMuscleGroupDistribution(
  computed: ExerciseUsageComputed,
): Array<{ id: number; name: string; count: number; percentage: number; isOthers: boolean }> {
  return prepareMuscleGroupDistribution(computed.totals, computed.percentages);
}

/**
 * Returns the intensity distribution array ready for the SegmentedBar.
 */
export function getIntensityDistribution(
  computed: ExerciseUsageComputed,
): Array<{ key: string; label: string; value: number; color: string }> {
  const { byIntensity: byIntensityPct } = computed.percentages;

  // Colors match the intensity tokens in tokens.css
  const intensityColors: Record<IntensityLevel, string> = {
    LOW: 'var(--color-intensity-low)',
    MEDIUM: 'var(--color-intensity-medium)',
    HIGH: 'var(--color-intensity-high)',
  };

  // Order for display: Alta, Media, Baja (HIGH, MEDIUM, LOW)
  const order: IntensityLevel[] = ['HIGH', 'MEDIUM', 'LOW'];
  const labels: Record<IntensityLevel, string> = messages.reports.rep02.intensityLevels;

  return order.map((level) => ({
    key: level,
    label: labels[level],
    value: byIntensityPct[level],
    color: intensityColors[level],
  }));
}
