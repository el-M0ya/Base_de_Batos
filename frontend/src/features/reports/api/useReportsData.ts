import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { getReportsApi } from './reportsApiSelector';
import type {
  AdjustmentCohortComparison,
  ExerciseAbandonmentReport,
  IntensityPerformanceCorrelation,
  ProgramDistributionRow,
  RoutineOption,
  RoutinePerformanceRow,
} from './types';

/** Stable cache keys for REP-04 through REP-06. */
export const reportDataKeys = {
  /** Prefix shared by the report data queries. */
  all: ['reports', 'data'] as const,
  /** Rows for one routine's REP-04 report. */
  routinePerformance: (routineId: string | undefined) =>
    ['reports', 'data', 'rep-04', routineId] as const,
  /** Routine choices for one REP-04 training program. */
  routineOptions: (programId: number) =>
    ['reports', 'data', 'rep-04', 'options', programId] as const,
  /** All REP-05 program distribution rows. */
  programDistributions: ['reports', 'data', 'rep-05'] as const,
  /** All REP-06a correlation rows. */
  intensityPerformanceCorrelations: ['reports', 'data', 'rep-06a'] as const,
  /** REP-06b availability and ranking rows. */
  exerciseAbandonment: ['reports', 'data', 'rep-06b'] as const,
  /** All REP-06c cohort comparison rows. */
  adjustmentCohortComparisons: ['reports', 'data', 'rep-06c'] as const,
};

/**
 * Loads the routine options of one program (REP-04 staff selector).
 *
 * @param programId - Selected program, or `null` while none is selected.
 */
export function useRoutineOptions(
  programId: number | null,
): UseQueryResult<RoutineOption[], Error> {
  const enabled = programId !== null && Number.isSafeInteger(programId) && programId > 0;
  return useQuery({
    queryKey: reportDataKeys.routineOptions(programId ?? 0),
    queryFn: () => getReportsApi().getRoutineOptions(programId ?? 0),
    enabled,
  });
}

/**
 * Returns whether a value can be sent as a positive routine identifier.
 *
 * @param routineId - Candidate routine identifier.
 * @returns `true` when the identifier contains only digits and is positive.
 */
function isValidRoutineId(routineId: string | undefined): routineId is string {
  return routineId !== undefined && /^[1-9]\d*$/.test(routineId);
}

/**
 * Loads REP-04 rows for one routine. The query stays disabled until a valid id
 * is selected, so an empty selector cannot accidentally request routine 0.
 *
 * @param routineId - Selected routine identifier.
 * @returns TanStack Query state for the routine performance rows.
 */
export function useRoutinePerformance(
  routineId: string | undefined,
): UseQueryResult<RoutinePerformanceRow[], Error> {
  return useQuery({
    queryKey: reportDataKeys.routinePerformance(routineId),
    queryFn: () =>
      isValidRoutineId(routineId)
        ? getReportsApi().getRoutinePerformance(routineId)
        : Promise.resolve([]),
    enabled: isValidRoutineId(routineId),
  });
}

/** Loads the complete REP-05 distribution used by the program filter. */
export function useProgramDistributions(): UseQueryResult<ProgramDistributionRow[], Error> {
  return useQuery({
    queryKey: reportDataKeys.programDistributions,
    queryFn: () => getReportsApi().getProgramDistributions(),
  });
}

/** Loads per-program intensity/performance correlation results for REP-06a. */
export function useIntensityPerformanceCorrelations(): UseQueryResult<
  IntensityPerformanceCorrelation[],
  Error
> {
  return useQuery({
    queryKey: reportDataKeys.intensityPerformanceCorrelations,
    queryFn: () => getReportsApi().getIntensityPerformanceCorrelations(),
  });
}

/** Loads REP-06b's availability state and any future ranking rows. */
export function useExerciseAbandonmentReport(): UseQueryResult<ExerciseAbandonmentReport, Error> {
  return useQuery({
    queryKey: reportDataKeys.exerciseAbandonment,
    queryFn: () => getReportsApi().getExerciseAbandonmentReport(),
  });
}

/** Loads adjustment-client versus site completion rates for REP-06c. */
export function useAdjustmentCohortComparisons(): UseQueryResult<
  AdjustmentCohortComparison[],
  Error
> {
  return useQuery({
    queryKey: reportDataKeys.adjustmentCohortComparisons,
    queryFn: () => getReportsApi().getAdjustmentCohortComparisons(),
  });
}
