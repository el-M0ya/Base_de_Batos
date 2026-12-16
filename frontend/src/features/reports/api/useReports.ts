import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { getReportsApi } from './reportsApiSelector';
import type { Rep01Result, Rep02Result, Rep03Result } from './types';

/** Filters for REP-01. */
export interface Rep01QueryFilters {
  programId: number | null;
  startDate?: string | undefined;
  endDate?: string | undefined;
}

/** Filters for REP-02. */
export interface Rep02QueryFilters {
  programId: number | null;
  startDate?: string | undefined;
  endDate?: string | undefined;
}

/** Filters for REP-03. */
export interface Rep03QueryFilters {
  reviewerId: string | number | null;
  startDate?: string | undefined;
  endDate?: string | undefined;
}

/** Stable cache keys for report queries. */
export const reportsKeys = {
  /** Prefix shared by every report query. */
  all: ['reports'] as const,
  /** Cache key for REP-01, including all applied filters. */
  rep01: (filters: Rep01QueryFilters) =>
    [
      'reports',
      'rep-01',
      filters.programId,
      filters.startDate ?? null,
      filters.endDate ?? null,
    ] as const,
  /** Cache key for REP-02, including all applied filters. */
  rep02: (filters: Rep02QueryFilters) =>
    [
      'reports',
      'rep-02',
      filters.programId,
      filters.startDate ?? null,
      filters.endDate ?? null,
    ] as const,
  /** Cache key for REP-03, including all applied filters. */
  rep03: (filters: Rep03QueryFilters) =>
    [
      'reports',
      'rep-03',
      filters.reviewerId,
      filters.startDate ?? null,
      filters.endDate ?? null,
    ] as const,
};

/** Loads REP-01 for a selected workout program and optional inclusive dates. */
export function useRep01(filters: Rep01QueryFilters): UseQueryResult<Rep01Result[], Error> {
  const programId = filters.programId ?? 0;
  const enabled = programId > 0;
  return useQuery({
    queryKey: reportsKeys.rep01(filters),
    enabled,
    queryFn: () =>
      getReportsApi().getRep01({
        idWorkoutProgram: programId,
        startDate: filters.startDate,
        endDate: filters.endDate,
      }),
  });
}

/** Loads REP-02 for a selected workout program and optional inclusive dates. */
export function useRep02(filters: Rep02QueryFilters): UseQueryResult<Rep02Result[], Error> {
  const programId = filters.programId ?? 0;
  const enabled = programId > 0;
  return useQuery({
    queryKey: reportsKeys.rep02(filters),
    enabled,
    queryFn: () =>
      getReportsApi().getRep02({
        idWorkoutProgram: programId,
        startDate: filters.startDate,
        endDate: filters.endDate,
      }),
  });
}

/** Loads REP-03 for a selected reviewer and optional inclusive dates. */
export function useRep03(filters: Rep03QueryFilters): UseQueryResult<Rep03Result[], Error> {
  const reviewerId = String(filters.reviewerId ?? '');
  const enabled = reviewerId.length > 0;
  return useQuery({
    queryKey: reportsKeys.rep03(filters),
    enabled,
    queryFn: () =>
      getReportsApi().getRep03({
        idReviewer: reviewerId,
        startDate: filters.startDate,
        endDate: filters.endDate,
      }),
  });
}
