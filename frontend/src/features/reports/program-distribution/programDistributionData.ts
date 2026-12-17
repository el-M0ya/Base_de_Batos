import { intensityKey, type IntensityKey } from '../../../shared/i18n/intensityName';
import type { ProgramDistributionRow } from '../api/types';

/** Most programs compared at once (#291): more cards stop being comparable. */
export const MAX_SELECTED_PROGRAMS = 4;
/** Programs preselected when the report opens. */
export const DEFAULT_SELECTED_PROGRAMS = 2;
/** Muscle-group bars shown per card before "+n más". */
export const VISIBLE_MUSCLE_GROUPS = 5;

/** Intensities in the order the bar draws them. */
export const INTENSITY_ORDER: readonly IntensityKey[] = ['HIGH', 'MEDIUM', 'LOW'];

/** Exercises of one muscle group inside a program. */
export interface MuscleGroupShare {
  id: number;
  name: string;
  exerciseCount: number;
}

/** One program of REP-05, built from its rows (one per muscle group × intensity). */
export interface ProgramDistribution {
  programId: number;
  programName: string;
  /** Approved routines of the program. */
  routineCount: number;
  /** Exercise uses in those routines. */
  exerciseCount: number;
  /** Exercise uses per routine intensity. */
  byIntensity: Record<IntensityKey, number>;
  /** Muscle groups, most used first. */
  muscleGroups: MuscleGroupShare[];
  /** `null` while the balance criteria are not defined (CRITERIA_UNSPECIFIED). */
  balanceCriteriaMet: boolean | null;
}

/** Fields the user can sort the cards by (RF-45). */
export type ProgramSortKey = 'programName' | 'routineCount' | 'exerciseCount';

/** One row of the PDF table. */
export interface ProgramDistributionPdfRow {
  program: string;
  muscleGroup: string;
  intensity: string;
  exercises: number;
  routines: number;
}

/**
 * Groups the backend rows by program, sorted by name.
 *
 * @remarks
 * `routineCount` comes from `programRoutineCount`: the per-row `routineCount`
 * counts routines per muscle group and intensity, so adding it up would count
 * a routine once per muscle group it trains.
 */
export function toProgramDistributions(
  rows: readonly ProgramDistributionRow[],
): ProgramDistribution[] {
  const programs = new Map<
    number,
    { program: ProgramDistribution; groups: Map<number, MuscleGroupShare> }
  >();

  for (const row of rows) {
    let entry = programs.get(row.programId);
    if (entry === undefined) {
      entry = {
        program: {
          programId: row.programId,
          programName: row.programName,
          routineCount: row.programRoutineCount,
          exerciseCount: 0,
          byIntensity: { HIGH: 0, MEDIUM: 0, LOW: 0 },
          muscleGroups: [],
          balanceCriteriaMet: row.balanceCriteriaMet,
        },
        groups: new Map(),
      };
      programs.set(row.programId, entry);
    }
    const { program, groups } = entry;
    program.exerciseCount += row.exerciseCount;
    const level = row.intensityLevel === null ? undefined : intensityKey(row.intensityLevel);
    if (level !== undefined) program.byIntensity[level] += row.exerciseCount;
    if (row.muscleGroupId !== null && row.exerciseCount > 0) {
      const current = groups.get(row.muscleGroupId);
      if (current === undefined) {
        groups.set(row.muscleGroupId, {
          id: row.muscleGroupId,
          name: row.muscleGroupName ?? '',
          exerciseCount: row.exerciseCount,
        });
      } else {
        current.exerciseCount += row.exerciseCount;
      }
    }
  }

  const result = [...programs.values()].map(({ program, groups }) => ({
    ...program,
    muscleGroups: [...groups.values()].sort(
      (a, b) => b.exerciseCount - a.exerciseCount || a.name.localeCompare(b.name, 'es'),
    ),
  }));
  return result.sort((a, b) => a.programName.localeCompare(b.programName, 'es'));
}

/**
 * Programs compared when the user has not chosen yet: the first ones by name,
 * preferring programs that have approved routines.
 */
export function defaultSelection(programs: readonly ProgramDistribution[]): number[] {
  const withRoutines = programs.filter((program) => program.routineCount > 0);
  const pool = withRoutines.length >= DEFAULT_SELECTED_PROGRAMS ? withRoutines : programs;
  return pool.slice(0, DEFAULT_SELECTED_PROGRAMS).map((program) => program.programId);
}

/** Adds a program to the selection, ignoring duplicates and the limit. */
export function addProgram(selected: readonly number[], programId: number): number[] {
  if (selected.includes(programId) || selected.length >= MAX_SELECTED_PROGRAMS) {
    return [...selected];
  }
  return [...selected, programId];
}

/** Removes a program from the selection. */
export function removeProgram(selected: readonly number[], programId: number): number[] {
  return selected.filter((id) => id !== programId);
}

/** Sorts the cards; ties fall back to the program name. */
export function sortPrograms(
  programs: readonly ProgramDistribution[],
  key: ProgramSortKey,
  direction: 'asc' | 'desc',
): ProgramDistribution[] {
  const sign = direction === 'asc' ? 1 : -1;
  return [...programs].sort((a, b) => {
    const byName = a.programName.localeCompare(b.programName, 'es');
    if (key === 'programName') return sign * byName;
    return sign * (a[key] - b[key]) || byName;
  });
}

/** Muscle groups drawn as bars, and how many are left for "+n más". */
export function visibleMuscleGroups(groups: readonly MuscleGroupShare[]): {
  visible: MuscleGroupShare[];
  hidden: number;
} {
  const visible = groups.slice(0, VISIBLE_MUSCLE_GROUPS);
  return { visible, hidden: groups.length - visible.length };
}

/** Width of a muscle-group bar: its share of the program's most used group. */
export function barPercent(value: number, groups: readonly MuscleGroupShare[]): number {
  const max = groups.reduce((top, group) => Math.max(top, group.exerciseCount), 0);
  return max === 0 ? 0 : Math.round((value / max) * 100);
}

/**
 * PDF table: the backend rows of the selected programs, in the order of the cards.
 *
 * @param rows - Every REP-05 row.
 * @param programs - Selected programs, already sorted like the cards.
 * @param labels - Texts for a program without approved routines and for intensities.
 */
export function toPdfRows(
  rows: readonly ProgramDistributionRow[],
  programs: readonly ProgramDistribution[],
  labels: { noRoutines: string; intensity: (value: string | null) => string },
): ProgramDistributionPdfRow[] {
  return programs.flatMap((program) => {
    const own = rows
      .filter((row) => row.programId === program.programId && row.muscleGroupId !== null)
      .sort(
        (a, b) =>
          (a.muscleGroupName ?? '').localeCompare(b.muscleGroupName ?? '', 'es') ||
          (a.intensityLevel ?? '').localeCompare(b.intensityLevel ?? ''),
      );
    if (own.length === 0) {
      return [
        {
          program: program.programName,
          muscleGroup: labels.noRoutines,
          intensity: labels.intensity(null),
          exercises: 0,
          routines: 0,
        },
      ];
    }
    return own.map((row) => ({
      program: program.programName,
      muscleGroup: row.muscleGroupName ?? '',
      intensity: labels.intensity(row.intensityLevel),
      exercises: row.exerciseCount,
      routines: row.routineCount,
    }));
  });
}
