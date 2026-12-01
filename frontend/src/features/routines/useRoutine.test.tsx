import { describe, expect, it, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { waitFor } from '@testing-library/react';
import { QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { createQueryClient } from '../../shared/api/queryClient';
import type { RoutineApi } from '../../shared/api/routines';
import { useRoutine } from './useRoutine';
import type { Routine } from '../../shared/types/routine';

const mocks = vi.hoisted(() => ({
  getRoutineApi: vi.fn(),
}));

vi.mock('../../shared/api/routinesApiSelector', () => ({
  getRoutineApi: mocks.getRoutineApi,
}));

const createMockApi = (overrides: Partial<RoutineApi>): RoutineApi => ({
  listPending: vi.fn(),
  getRoutine: vi.fn(),
  reviewRoutine: vi.fn(),
  replaceRoutine: vi.fn(),
  listValidations: vi.fn(),
  resubmitRoutine: vi.fn(),
  ...overrides,
});

const createWrapper = () => {
  const queryClient = createQueryClient();
  queryClient.setQueryDefaults(['routine', 1001], { retry: 0 });
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};

const routine: Routine = {
  id: 1001,
  idWorkoutProgram: 1,
  idTrainerCreator: 10,
  creationDate: '2026-11-25',
  status: 'PENDING_REVIEW',
  parameters: {
    totalExercises: 8,
    intensityLevel: 'ALTO',
    strengthRatio: 60,
    cardioRatio: 20,
    flexibilityRatio: 20,
    coveredMuscleGroupIds: [1, 2, 3, 4],
  },
  composition: [
    { idExercise: 1, executionOrder: 1, sets: 4, repetitions: 6, restSeconds: 120 },
  ],
  structure: {
    blocks: [
      { type: 'warmup', order: 1, durationMin: 8 },
    ],
  },
};

beforeEach(() => {
  mocks.getRoutineApi.mockReset();
});

describe('useRoutine', () => {
  it('returns the routine detail by id', async () => {
    mocks.getRoutineApi.mockReturnValue(
      createMockApi({ getRoutine: vi.fn().mockResolvedValue(routine) }),
    );

    const { result } = renderHook(() => useRoutine(1001), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.data).toEqual(routine);
    expect(mocks.getRoutineApi().getRoutine).toHaveBeenCalledWith(1001);
  });

  it('does not call the API when id is invalid', () => {
    renderHook(() => useRoutine(0), {
      wrapper: createWrapper(),
    });

    expect(mocks.getRoutineApi).not.toHaveBeenCalled();
  });

  it('propagates errors from the API', async () => {
    const error = new Error('La rutina no existe.');
    mocks.getRoutineApi.mockReturnValue(
      createMockApi({ getRoutine: vi.fn().mockRejectedValue(error) }),
    );

    const { result } = renderHook(() => useRoutine(1001), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.error).toBe(error));

    expect(result.current.data).toBeUndefined();
  });
});
