import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { EntityId, RoutineApi, RoutineDetail, RoutineSummary } from './types';

const mocks = vi.hoisted(() => ({
  getRoutineApi: vi.fn(),
  listByProgram: vi.fn(),
  getById: vi.fn(),
  listAuthorizedPrograms: vi.fn(),
}));

vi.mock('./routineApiSelector', () => ({
  getRoutineApi: mocks.getRoutineApi,
}));

import {
  routineQueryKeys,
  useAuthorizedRoutinePrograms,
  useRoutineDetail,
  useRoutines,
} from './useRoutines';

const summary: RoutineSummary = {
  routineId: '23',
  trainingProgramId: '12',
  trainerCreatorId: '7',
  creationDate: '2026-03-01',
  status: 'APPROVED',
};

const detail: RoutineDetail = {
  ...summary,
  parameters: {
    totalExercises: 1,
    intensityLevel: 'HIGH',
    cardioRatio: '25.50',
    strengthRatio: '74.50',
    flexibilityRatio: '0',
    coveredMuscleGroupIds: ['3'],
  },
  composition: [
    {
      exerciseId: '99',
      executionOrder: 1,
      sets: 3,
      repetitions: 8,
      restSeconds: 45,
    },
  ],
  structure: {
    blocks: [
      {
        blockType: 'SET',
        order: 1,
        exerciseId: '99',
        sets: 3,
        repetitions: 8,
        children: [
          {
            blockType: 'REST',
            order: 1,
            durationSeconds: 60,
            children: [],
          },
        ],
      },
    ],
  },
};

function createWrapper(queryClient: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  };
}

function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: 30_000 },
    },
  });
}

afterEach(() => {
  cleanup();
});

beforeEach(() => {
  vi.clearAllMocks();
  mocks.listByProgram.mockResolvedValue([summary]);
  mocks.getById.mockResolvedValue(detail);
  mocks.listAuthorizedPrograms.mockResolvedValue([{ id: '12', name: 'Fuerza' }]);
  mocks.getRoutineApi.mockReturnValue({
    listByProgram: mocks.listByProgram,
    getById: mocks.getById,
    listAuthorizedPrograms: mocks.listAuthorizedPrograms,
  } satisfies RoutineApi);
});

describe('routine query hooks', () => {
  it('loads and caches authorized programs through the selected API', async () => {
    const queryClient = createQueryClient();
    const wrapper = createWrapper(queryClient);
    const first = renderHook(() => useAuthorizedRoutinePrograms(), { wrapper });

    await waitFor(() => expect(first.result.current.isSuccess).toBe(true));

    const second = renderHook(() => useAuthorizedRoutinePrograms(), { wrapper });
    expect(second.result.current.data).toEqual([{ id: '12', name: 'Fuerza' }]);
    expect(mocks.getRoutineApi).toHaveBeenCalledOnce();
    expect(mocks.listAuthorizedPrograms).toHaveBeenCalledOnce();
    expect(routineQueryKeys.authorizedPrograms()).toEqual(['routines', 'authorized-programs']);
  });

  it('preserves the original error from an authorized-program query', async () => {
    const error = new Error('No fue posible consultar los programas autorizados.');
    mocks.listAuthorizedPrograms.mockRejectedValueOnce(error);
    const queryClient = createQueryClient();
    const { result } = renderHook(() => useAuthorizedRoutinePrograms(), {
      wrapper: createWrapper(queryClient),
    });

    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(result.current.error).toBe(error);
  });

  it('loads program routines through the selected API', async () => {
    const queryClient = createQueryClient();
    const { result } = renderHook(() => useRoutines(12), {
      wrapper: createWrapper(queryClient),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data).toEqual([summary]);
    expect(mocks.getRoutineApi).toHaveBeenCalledOnce();
    expect(mocks.listByProgram).toHaveBeenCalledWith('12');
  });

  it('loads routine detail through the selected API', async () => {
    const queryClient = createQueryClient();
    const { result } = renderHook(() => useRoutineDetail('23'), {
      wrapper: createWrapper(queryClient),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data).toEqual(detail);
    expect(mocks.getRoutineApi).toHaveBeenCalledOnce();
    expect(mocks.getById).toHaveBeenCalledWith('23');
  });

  it('preserves the original error from a failed list query', async () => {
    const error = new Error('El servidor no está disponible.');
    mocks.listByProgram.mockRejectedValueOnce(error);
    const queryClient = createQueryClient();
    const { result } = renderHook(() => useRoutines(12), {
      wrapper: createWrapper(queryClient),
    });

    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(result.current.error).toBe(error);
  });

  it('preserves the original error from a failed detail query', async () => {
    const error = new Error('No tienes permiso para consultar esta rutina.');
    mocks.getById.mockRejectedValueOnce(error);
    const queryClient = createQueryClient();
    const { result } = renderHook(() => useRoutineDetail(23), {
      wrapper: createWrapper(queryClient),
    });

    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(result.current.error).toBe(error);
  });

  const invalidIdentifiers: Array<EntityId | null | undefined> = [
    undefined,
    null,
    '',
    '  ',
    'abc',
    '1.2',
    '0',
    '9007199254740992',
    0,
    -1,
    1.5,
    Number.MAX_SAFE_INTEGER + 1,
    NaN,
    Infinity,
  ];

  it.each(invalidIdentifiers)(
    'disables both queries for invalid identifier %s',
    async (identifier) => {
      const queryClient = createQueryClient();
      const wrapper = createWrapper(queryClient);
      const list = renderHook(() => useRoutines(identifier), { wrapper });
      const routine = renderHook(() => useRoutineDetail(identifier), { wrapper });

      expect(list.result.current.fetchStatus).toBe('idle');
      expect(routine.result.current.fetchStatus).toBe('idle');
      expect(mocks.getRoutineApi).not.toHaveBeenCalled();
      expect(mocks.listByProgram).not.toHaveBeenCalled();
      expect(mocks.getById).not.toHaveBeenCalled();
    },
  );

  it('uses the same cache entry for numeric and string program identifiers', async () => {
    const queryClient = createQueryClient();
    const wrapper = createWrapper(queryClient);
    const numeric = renderHook(() => useRoutines(12), { wrapper });
    const string = renderHook(() => useRoutines('12'), { wrapper });

    await waitFor(() => expect(numeric.result.current.isSuccess).toBe(true));

    expect(string.result.current.data).toEqual([summary]);
    expect(mocks.listByProgram).toHaveBeenCalledOnce();
    expect(routineQueryKeys.listByProgram(12)).toEqual(['routines', 'list', '12']);
    expect(routineQueryKeys.listByProgram('12')).toEqual(['routines', 'list', '12']);
  });

  it('uses the same cached detail for numeric and string routine identifiers', async () => {
    const queryClient = createQueryClient();
    const wrapper = createWrapper(queryClient);
    const numeric = renderHook(() => useRoutineDetail(23), { wrapper });
    const string = renderHook(() => useRoutineDetail('23'), { wrapper });

    await waitFor(() => expect(numeric.result.current.isSuccess).toBe(true));

    expect(string.result.current.data).toEqual(detail);
    expect(mocks.getById).toHaveBeenCalledOnce();
    expect(routineQueryKeys.detail(23)).toEqual(['routines', 'detail', '23']);
    expect(routineQueryKeys.detail('23')).toEqual(['routines', 'detail', '23']);
  });
});
