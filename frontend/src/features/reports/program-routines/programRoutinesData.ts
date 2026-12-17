import type { Rep01Result } from '../api/types';
import { intensityKey, intensityName } from '../../../shared/i18n/intensityName';
import { formatPercent } from '../../../shared/i18n/formatPercent';
import { messages } from '../../../shared/i18n/messages';
import { routineName } from '../../../shared/i18n/routineName';

const t = messages.reports.rep01;

/** Summary tiles for report header. */
export interface SummaryData {
  total: number;
  distinctTrainers: number;
  avgExercises: number;
  approved: number;
  approvedLabel: string;
}

/** Segment for SegmentedBar (intensity distribution). */
export interface IntensitySegment {
  key: 'HIGH' | 'MEDIUM' | 'LOW';
  label: string;
  value: number;
  color: string;
}

/** Sort option for ReportResultsHeader (string-based). */
export interface Rep01SortOption {
  value: string;
  label: string;
}

/** Computes summary numbers. */
export function computeSummary(rows: readonly Rep01Result[]): SummaryData {
  const total = rows.length;
  const distinctTrainers = new Set(rows.map((r) => r.idTrainerCreator)).size;
  const avgExercises =
    total > 0
      ? Math.round((rows.reduce((sum, r) => sum + r.totalExercises, 0) / total) * 10) / 10
      : 0;
  const approved = rows.filter((r) => r.status === 'APPROVED').length;
  return {
    total,
    distinctTrainers,
    avgExercises,
    approved,
    approvedLabel: t.tiles.approved(approved, total),
  };
}

/** Intensity segments for SegmentedBar (order: HIGH, MEDIUM, LOW). */
export function intensitySegments(rows: readonly Rep01Result[]): IntensitySegment[] {
  const counts: Record<'HIGH' | 'MEDIUM' | 'LOW', number> = { HIGH: 0, MEDIUM: 0, LOW: 0 };
  for (const row of rows) {
    const key = intensityKey(row.intensityLevel);
    if (key) counts[key]++;
  }
  return [
    {
      key: 'HIGH',
      label: t.intensitySegments.HIGH,
      value: counts.HIGH,
      color: 'var(--color-intensity-high)',
    },
    {
      key: 'MEDIUM',
      label: t.intensitySegments.MEDIUM,
      value: counts.MEDIUM,
      color: 'var(--color-intensity-medium)',
    },
    {
      key: 'LOW',
      label: t.intensitySegments.LOW,
      value: counts.LOW,
      color: 'var(--color-intensity-low)',
    },
  ];
}

/** 8 sort options for REP-01 (string-based for ReportResultsHeader). */
export const rep01SortOptions: Rep01SortOption[] = (
  Object.keys(t.sortOptions) as (keyof typeof t.sortOptions)[]
).map((value) => ({ value, label: t.sortOptions[value] }));

/** getSortValue for useReportSort - handles semantic intensity ordering. */
export function getRep01SortValue(item: Rep01Result, accessor: keyof Rep01Result): string | number {
  if (accessor === 'intensityLevel') {
    const key = intensityKey(item.intensityLevel);
    if (key === undefined) return 0;
    const order: Record<typeof key, number> = { LOW: 1, MEDIUM: 2, HIGH: 3 };
    return order[key] ?? 0;
  }
  if (accessor === 'status') {
    return item.status === 'APPROVED' ? 0 : 1;
  }
  const value = item[accessor];
  if (Array.isArray(value)) return value.length;
  return value ?? '';
}

/** PDF table rows with resolved muscle group names. */
export interface PdfRow {
  routine: string;
  trainer: string;
  date: string;
  status: string;
  intensity: string;
  exercises: number;
  strength: string;
  cardio: string;
  flexibility: string;
  muscleGroups: string;
}

/** Converts the sorted REP-01 rows into the plain-text rows of the PDF table. */
export function toPdfRows(
  rows: readonly Rep01Result[],
  muscleGroupMap: Map<string, string>,
  _programName: string,
  _dateRange: { start?: string; end?: string },
): PdfRow[] {
  return rows.map((row) => ({
    routine: routineName(row.routineName, row.idRoutine),
    trainer: row.trainerName,
    date: row.creationDate,
    status: messages.routineList.status[row.status],
    intensity: intensityName(row.intensityLevel),
    exercises: row.totalExercises,
    strength: formatPercent(row.strengthRatio),
    cardio: formatPercent(row.cardioRatio),
    flexibility: formatPercent(row.flexibilityRatio),
    muscleGroups:
      row.coveredMuscleGroupIds.length > 0
        ? row.coveredMuscleGroupIds
            .map((id: number) => muscleGroupMap.get(String(id)) ?? `#${id}`)
            .join(', ')
        : messages.common.emptyValue,
  }));
}
