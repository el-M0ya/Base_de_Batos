import { QueryClientProvider } from '@tanstack/react-query';
import { cleanup, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createQueryClient } from '../../../shared/api/queryClient';
import type { ReportsApi } from './types';

const mocks = vi.hoisted(() => ({
  getReportsApi: vi.fn(),
  getRep01: vi.fn(),
  getRep02: vi.fn(),
  getRep03: vi.fn(),
}));

vi.mock('./reportsApiSelector', () => ({
  getReportsApi: mocks.getReportsApi,
}));

import { reportsKeys, useRep01, useRep02, useRep03 } from './useReports';

function createWrapper(queryClient = createQueryClient()) {
  queryClient.setQueryDefaults(['reports'], { retry: 0 });
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  };
}

function createMockApi(overrides: Partial<ReportsApi> = {}): ReportsApi {
  return {
    getRep01: mocks.getRep01,
    getRep02: mocks.getRep02,
    getRep03: mocks.getRep03,
    getRoutineOptions: vi.fn(),
    getRoutinePerformance: vi.fn(),
    getProgramDistributions: vi.fn(),
    getIntensityPerformanceCorrelations: vi.fn(),
    getExerciseAbandonmentReport: vi.fn(),
    getAdjustmentCohortComparisons: vi.fn(),
    ...overrides,
  };
}

afterEach(cleanup);

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getReportsApi.mockReturnValue(createMockApi());
  mocks.getRep01.mockResolvedValue([]);
  mocks.getRep02.mockResolvedValue([]);
  mocks.getRep03.mockResolvedValue([]);
});

describe('reports query keys', () => {
  it('includes every applied REP-01 filter', () => {
    expect(
      reportsKeys.rep01({ programId: 11, startDate: '2026-12-01', endDate: '2026-12-31' }),
    ).toEqual(['reports', 'rep-01', 11, '2026-12-01', '2026-12-31']);
  });

  it('includes every applied REP-02 filter', () => {
    expect(
      reportsKeys.rep02({ programId: 10, startDate: undefined, endDate: '2026-12-31' }),
    ).toEqual(['reports', 'rep-02', 10, null, '2026-12-31']);
  });

  it('includes every applied REP-03 filter', () => {
    expect(
      reportsKeys.rep03({ reviewerId: 7, startDate: '2026-12-01', endDate: undefined }),
    ).toEqual(['reports', 'rep-03', 7, '2026-12-01', null]);
  });
});

describe('useRep01', () => {
  it('loads REP-01 and sends numeric program and date filters', async () => {
    const rows = [
      {
        idRoutine: 1001,
        status: 'APPROVED',
        idTrainerCreator: 2,
        trainerName: 'Marcos García',
        creationDate: '2026-12-01',
        totalExercises: 8,
        intensityLevel: 'MEDIUM',
        cardioRatio: 30,
        strengthRatio: 50,
        flexibilityRatio: 20,
        coveredMuscleGroupIds: [1, 2],
      },
    ];
    mocks.getRep01.mockResolvedValue(rows);

    const query = renderHook(
      () =>
        useRep01({
          programId: 11,
          startDate: '2026-12-01',
          endDate: '2026-12-31',
        }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(query.result.current.isSuccess).toBe(true));
    expect(query.result.current.data).toEqual(rows);
    expect(mocks.getRep01).toHaveBeenCalledWith({
      idWorkoutProgram: 11,
      startDate: '2026-12-01',
      endDate: '2026-12-31',
    });
  });

  it('is disabled while the required program id is missing', () => {
    const query = renderHook(
      () => useRep01({ programId: null, startDate: undefined, endDate: undefined }),
      { wrapper: createWrapper() },
    );

    expect(query.result.current.fetchStatus).toBe('idle');
    expect(mocks.getRep01).not.toHaveBeenCalled();
  });

  it('separates and changes cached results for different program filters', async () => {
    mocks.getRep01
      .mockResolvedValueOnce([{ idRoutine: 1001 }])
      .mockResolvedValueOnce([{ idRoutine: 1007 }]);
    const queryClient = createQueryClient();
    const query = renderHook(({ filters }) => useRep01(filters), {
      initialProps: {
        filters: { programId: 11 as number | null, startDate: undefined, endDate: undefined },
      },
      wrapper: createWrapper(queryClient),
    });

    await waitFor(() => expect(query.result.current.data).toEqual([{ idRoutine: 1001 }]));

    query.rerender({
      filters: { programId: 10 as number | null, startDate: undefined, endDate: undefined },
    });

    await waitFor(() => expect(query.result.current.data).toEqual([{ idRoutine: 1007 }]));
    expect(queryClient.getQueryData(reportsKeys.rep01({ programId: 11 }))).toEqual([
      { idRoutine: 1001 },
    ]);
  });

  it('propagates REP-01 errors', async () => {
    mocks.getRep01.mockRejectedValue(new Error('REP-01 failed'));
    const query = renderHook(() => useRep01({ programId: 11 }), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(query.result.current.isError).toBe(true));
    expect(query.result.current.error).toEqual(new Error('REP-01 failed'));
  });
});

describe('useRep02', () => {
  it('loads REP-02 and sends numeric program and date filters', async () => {
    mocks.getRep02.mockResolvedValue([
      {
        idExercise: 31,
        exerciseName: 'Sentadilla',
        routineIntensity: 'HIGH',
        idMuscleGroup: 2,
        muscleGroupName: 'Piernas',
        usageCount: 4,
      },
    ]);
    const query = renderHook(
      () => useRep02({ programId: 11, startDate: '2026-12-01', endDate: undefined }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(query.result.current.isSuccess).toBe(true));
    expect(mocks.getRep02).toHaveBeenCalledWith({
      idWorkoutProgram: 11,
      startDate: '2026-12-01',
      endDate: undefined,
    });
  });

  it('is disabled while the required program id is missing', () => {
    const query = renderHook(() => useRep02({ programId: 0 }), { wrapper: createWrapper() });
    expect(query.result.current.fetchStatus).toBe('idle');
    expect(mocks.getRep02).not.toHaveBeenCalled();
  });

  it('propagates REP-02 errors', async () => {
    mocks.getRep02.mockRejectedValue(new Error('REP-02 failed'));
    const query = renderHook(() => useRep02({ programId: 11 }), { wrapper: createWrapper() });
    await waitFor(() => expect(query.result.current.isError).toBe(true));
    expect(query.result.current.error).toEqual(new Error('REP-02 failed'));
  });
});

describe('useRep03', () => {
  it('loads REP-03 and sends the reviewer id as text with the date filters', async () => {
    mocks.getRep03.mockResolvedValue([
      {
        idValidation: 501,
        idRoutine: 1001,
        idReviewer: 7,
        reviewerName: 'Marcos García',
        validationDate: '2026-12-05',
        decision: 'APPROVED',
        observations: null,
      },
    ]);
    const query = renderHook(
      () => useRep03({ reviewerId: 7, startDate: undefined, endDate: '2026-12-31' }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(query.result.current.isSuccess).toBe(true));
    expect(mocks.getRep03).toHaveBeenCalledWith({
      idReviewer: '7',
      startDate: undefined,
      endDate: '2026-12-31',
    });
  });

  it('is disabled while the required reviewer id is missing', () => {
    const query = renderHook(() => useRep03({ reviewerId: null }), {
      wrapper: createWrapper(),
    });
    expect(query.result.current.fetchStatus).toBe('idle');
    expect(mocks.getRep03).not.toHaveBeenCalled();
  });

  it('propagates REP-03 errors', async () => {
    mocks.getRep03.mockRejectedValue(new Error('REP-03 failed'));
    const query = renderHook(() => useRep03({ reviewerId: 7 }), { wrapper: createWrapper() });
    await waitFor(() => expect(query.result.current.isError).toBe(true));
    expect(query.result.current.error).toEqual(new Error('REP-03 failed'));
  });
});
