import { useQueries, useQuery, type UseQueryResult } from '@tanstack/react-query';
import { getRoutineApi } from '../../../shared/api/routinesApiSelector';
import type { AuthorizedRoutineProgram } from '../../../shared/types/routine';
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
 * Loads the programs the authenticated trainer may work with (REP-04 picker).
 *
 * @remarks
 * Same cache key as `features/routines`, so both screens share one request.
 */
export function useAuthorizedPrograms(): UseQueryResult<AuthorizedRoutineProgram[], Error> {
  return useQuery({
    queryKey: ['routines', 'authorized-programs'],
    queryFn: () => getRoutineApi().listAuthorizedPrograms(),
  });
}

/** Loads routine choices for all supplied programs, preserving one cache per program. */
export function useRoutineOptionsForPrograms(
  programs: readonly { id: number }[],
): UseQueryResult<RoutineOption[], Error>[] {
  return useQueries({
    queries: programs.map((program) => ({
      queryKey: reportDataKeys.routineOptions(program.id),
      queryFn: () => getReportsApi().getRoutineOptions(program.id),
      enabled: Number.isSafeInteger(program.id) && program.id > 0,
    })),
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
