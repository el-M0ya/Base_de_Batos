import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../../shared/api/apiError';
import type { RoutineApi } from '../../../shared/api/routines';
import type { Routine, RoutineSummary } from '../../../shared/types/routine';

const mocks = vi.hoisted(() => ({
  getRoutineApi: vi.fn(),
  listByProgram: vi.fn(),
  getRoutine: vi.fn(),
  getActiveRoutineForClient: vi.fn(),
  listAuthorizedPrograms: vi.fn(),
  listPending: vi.fn(),
}));

vi.mock('../../../shared/api/routinesApiSelector', () => ({
  getRoutineApi: mocks.getRoutineApi,
}));

import {
  routineQueryKeys,
  useAuthorizedRoutinePrograms,
  useClientActiveRoutine,
  usePendingRoutines,
  useRoutineDetail,
  useRoutinesForPrograms,
} from './useRoutines';

const summary: RoutineSummary = {
  id: 23,
  idWorkoutProgram: 12,
  idTrainerCreator: 7,
  creationDate: '2026-03-01',
  status: 'APPROVED',
};

const detail: Routine = {
  ...summary,
  parameters: {
    totalExercises: 1,
    intensityLevel: 'HIGH',
    cardioRatio: 25.5,
    strengthRatio: 74.5,
    flexibilityRatio: 0,
    coveredMuscleGroupIds: [3],
  },
  composition: [{ idExercise: 99, executionOrder: 1, sets: 3, repetitions: 8, restSeconds: 45 }],
  structure: { blocks: [] },
};

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 30_000 } },
  });
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  };
}

function createMockApi(): RoutineApi {
  return {
    listAuthorizedPrograms: mocks.listAuthorizedPrograms,
    listByProgram: mocks.listByProgram,
    listPending: mocks.listPending,
    listByCreator: vi.fn(),
    getRoutine: mocks.getRoutine,
    getActiveRoutineForClient: mocks.getActiveRoutineForClient,
    generateRoutine: vi.fn(),
    reviewRoutine: vi.fn(),
    replaceRoutine: vi.fn(),
    listValidations: vi.fn(),
    resubmitRoutine: vi.fn(),
  };
}

afterEach(cleanup);

beforeEach(() => {
  vi.clearAllMocks();
  mocks.listAuthorizedPrograms.mockResolvedValue([{ id: 12, name: 'Fuerza' }]);
  mocks.listByProgram.mockResolvedValue([summary]);
  mocks.listPending.mockResolvedValue([summary]);
  mocks.getRoutine.mockResolvedValue(detail);
  mocks.getActiveRoutineForClient.mockResolvedValue(detail);
  mocks.getRoutineApi.mockReturnValue(createMockApi());
});

describe('routine query hooks', () => {
  it('loads authorized programs and merges the routines of several programs', async () => {
    const otherSummary: RoutineSummary = { ...summary, id: 24, idWorkoutProgram: 15 };
    mocks.listByProgram.mockImplementation((programId: number) =>
      Promise.resolve(programId === 12 ? [summary] : [otherSummary]),
    );
    const wrapper = createWrapper();
    const programs = renderHook(() => useAuthorizedRoutinePrograms(), { wrapper });
    await waitFor(() => expect(programs.result.current.data).toBeDefined());

    const routines = renderHook(() => useRoutinesForPrograms([12, '15']), { wrapper });
    await waitFor(() => expect(routines.result.current.isLoading).toBe(false));

    expect(programs.result.current.data).toEqual([{ id: 12, name: 'Fuerza' }]);
    expect(routines.result.current.data).toEqual([summary, otherSummary]);
    expect(routines.result.current.isError).toBe(false);
    expect(mocks.listByProgram).toHaveBeenCalledWith(12);
    expect(mocks.listByProgram).toHaveBeenCalledWith(15);
    expect(routineQueryKeys.listByProgram('12')).toEqual(['routines', 'list', 12]);
  });

  it('keeps the loaded programs when one fails and retries only the failed one', async () => {
    mocks.listByProgram.mockImplementation((programId: number) =>
      programId === 12 ? Promise.resolve([summary]) : Promise.reject(new Error('Fallo')),
    );
    const wrapper = createWrapper();
    const routines = renderHook(() => useRoutinesForPrograms([12, 15]), { wrapper });
    await waitFor(() => expect(routines.result.current.isError).toBe(true));

    expect(routines.result.current.data).toEqual([summary]);
    mocks.listByProgram.mockClear();
    routines.result.current.refetch();

    await waitFor(() => expect(mocks.listByProgram).toHaveBeenCalledOnce());
    expect(mocks.listByProgram).toHaveBeenCalledWith(15);
  });

  it('loads routine detail and pending routines through the shared API', async () => {
    const wrapper = createWrapper();
    const routine = renderHook(() => useRoutineDetail('23'), { wrapper });
    const pending = renderHook(() => usePendingRoutines(), { wrapper });

    await waitFor(() => expect(routine.result.current.isSuccess).toBe(true));
    await waitFor(() => expect(pending.result.current.isSuccess).toBe(true));

    expect(routine.result.current.data).toEqual(detail);
    expect(pending.result.current.data).toEqual([summary]);
    expect(mocks.getRoutine).toHaveBeenCalledWith(23);
    expect(mocks.listPending).toHaveBeenCalledOnce();
  });

  it('loads a client active routine using a cache key scoped to that client', async () => {
    const wrapper = createWrapper();
    const activeRoutine = renderHook(() => useClientActiveRoutine('401'), { wrapper });

    await waitFor(() => expect(activeRoutine.result.current.isSuccess).toBe(true));

    expect(mocks.getActiveRoutineForClient).toHaveBeenCalledWith('401');
    expect(routineQueryKeys.activeClient('401')).toEqual(['routines', 'active-client', '401']);
  });

  it('does not retry a 404 for a client with no active routine', async () => {
    const notFound = new ApiError(404, 'No active routine.', 'RESOURCE_NOT_FOUND');
    mocks.getActiveRoutineForClient.mockRejectedValueOnce(notFound);
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: 1, retryDelay: 0 } },
    });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const activeRoutine = renderHook(() => useClientActiveRoutine('401'), { wrapper });

    await waitFor(() => expect(activeRoutine.result.current.isError).toBe(true));

    expect(mocks.getActiveRoutineForClient).toHaveBeenCalledOnce();
    expect(activeRoutine.result.current.error).toBe(notFound);
  });

  it('preserves API errors for the detail query', async () => {
    const detailError = new Error('No tienes permiso para consultar esta rutina.');
    mocks.getRoutine.mockRejectedValueOnce(detailError);
    const wrapper = createWrapper();
    const routine = renderHook(() => useRoutineDetail(23), { wrapper });

    await waitFor(() => expect(routine.result.current.isError).toBe(true));

    expect(routine.result.current.error).toBe(detailError);
  });

  it.each([undefined, null, '', 'abc', '1.2', '0', 0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1])(
    'does not query for invalid identifiers: %s',
    async (identifier) => {
      const wrapper = createWrapper();
      const list = renderHook(
        () =>
          useRoutinesForPrograms(
            identifier === undefined || identifier === null ? [] : [identifier],
          ),
        { wrapper },
      );
      const routine = renderHook(() => useRoutineDetail(identifier), { wrapper });

      expect(list.result.current.data).toEqual([]);
      expect(list.result.current.isLoading).toBe(false);
      expect(routine.result.current.fetchStatus).toBe('idle');
      expect(mocks.listByProgram).not.toHaveBeenCalled();
      expect(mocks.getRoutine).not.toHaveBeenCalled();
    },
  );
});
