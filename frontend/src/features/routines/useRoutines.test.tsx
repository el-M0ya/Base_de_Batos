import { describe, expect, it, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { waitFor } from '@testing-library/react';
import { QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { createQueryClient } from '../../shared/api/queryClient';
import type { RoutineApi } from '../../shared/api/routines';
import { useRoutines } from './useRoutines';
import type { RoutineSummary } from '../../shared/types/routine';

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
  queryClient.setQueryDefaults(['routines'], { retry: 0 });
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};

const routineSummary: RoutineSummary = {
  id: 1001,
  idWorkoutProgram: 1,
  idTrainerCreator: 10,
  creationDate: '2026-11-25',
  status: 'PENDING_REVIEW',
};

beforeEach(() => {
  mocks.getRoutineApi.mockReset();
});

describe('useRoutines', () => {
  it('returns the pending routines list', async () => {
    mocks.getRoutineApi.mockReturnValue(
      createMockApi({ listPending: vi.fn().mockResolvedValue([routineSummary]) }),
    );

    const { result } = renderHook(() => useRoutines(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.data).toEqual([routineSummary]);
    expect(result.current.error).toBeNull();
  });

  it('propagates errors from the API', async () => {
    const error = new Error('No se pudieron cargar las rutinas.');
    mocks.getRoutineApi.mockReturnValue(
      createMockApi({ listPending: vi.fn().mockRejectedValue(error) }),
    );

    const { result } = renderHook(() => useRoutines(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.error).toBe(error));

    expect(result.current.data).toBeUndefined();
  });
});
