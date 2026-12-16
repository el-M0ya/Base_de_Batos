import type { Rep01Result } from '../api/types';
import { intensityKey, intensityName } from '../../../shared/i18n/intensityName';
import { formatPercent } from '../../../shared/i18n/formatPercent';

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
    approvedLabel: `${approved} / ${total} aprobadas`,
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
    { key: 'HIGH', label: 'Alta', value: counts.HIGH, color: 'var(--color-intensity-high)' },
    { key: 'MEDIUM', label: 'Media', value: counts.MEDIUM, color: 'var(--color-intensity-medium)' },
    { key: 'LOW', label: 'Baja', value: counts.LOW, color: 'var(--color-intensity-low)' },
  ];
}

/** 8 sort options for REP-01 (string-based for ReportResultsHeader). */
export const rep01SortOptions: Rep01SortOption[] = [
  { value: 'creationDate', label: 'Fecha (más reciente)' },
  { value: 'trainerName', label: 'Entrenador (A–Z)' },
  { value: 'status', label: 'Estado' },
  { value: 'intensityLevel', label: 'Intensidad (Baja → Alta)' },
  { value: 'totalExercises', label: 'Nº ejercicios' },
  { value: 'strengthRatio', label: '% Fuerza' },
  { value: 'cardioRatio', label: '% Cardio' },
  { value: 'flexibilityRatio', label: '% Flexibilidad' },
];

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
    routine: row.routineName ?? `Rutina #${row.idRoutine}`,
    trainer: row.trainerName,
    date: row.creationDate,
    status: row.status,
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
        : '—',
  }));
}
