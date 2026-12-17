import { describe, expect, it, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { waitFor } from '@testing-library/react';
import { QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { createQueryClient } from '../../../shared/api/queryClient';
import type { RoutineApi } from '../../../shared/api/routines';
import {
  usePendingReviews,
  useRoutineValidations,
  useReviewRoutine,
  useReplaceRoutine,
  useResubmitRoutine,
} from './useRoutineReview';
import type { RoutineSummary } from '../../../shared/types/routine';

const mocks = vi.hoisted(() => ({
  getRoutineApi: vi.fn(),
}));

vi.mock('../../../shared/api/routinesApiSelector', () => ({
  getRoutineApi: mocks.getRoutineApi,
}));

const createMockApi = (overrides: Partial<RoutineApi>): RoutineApi => ({
  listAuthorizedPrograms: vi.fn(),
  listByProgram: vi.fn(),
  listPending: vi.fn(),
  listByCreator: vi.fn(),
  getRoutine: vi.fn(),
  getActiveRoutineForClient: vi.fn(),
  generateRoutine: vi.fn(),
  reviewRoutine: vi.fn(),
  replaceRoutine: vi.fn(),
  listValidations: vi.fn(),
  resubmitRoutine: vi.fn(),
  submitForReview: vi.fn(),
  ...overrides,
});

const createWrapper = () => {
  const queryClient = createQueryClient();
  queryClient.setQueryDefaults(['pending-reviews'], { retry: 0 });
  queryClient.setQueryDefaults(['routine-validations', 1001], { retry: 0 });
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};

const pendingSummaries: RoutineSummary[] = [
  {
    id: 1001,
    name: 'Rutina demo 1001',
    idWorkoutProgram: 1,
    idTrainerCreator: 10,
    creationDate: '2026-11-25',
    status: 'PENDING_REVIEW',
  },
];

beforeEach(() => {
  mocks.getRoutineApi.mockReset();
});

describe('usePendingReviews', () => {
  it('returns routines pending review', async () => {
    mocks.getRoutineApi.mockReturnValue(
      createMockApi({ listPending: vi.fn().mockResolvedValue(pendingSummaries) }),
    );

    const { result } = renderHook(() => usePendingReviews(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.data).toEqual(pendingSummaries);
  });
});

describe('useRoutineValidations', () => {
  it('returns validation history for a routine', async () => {
    const validations = [
      {
        id: 5001,
        idRoutine: 1001,
        idReviewer: 20,
        decision: 'REJECTED',
        validationDate: '2026-11-26',
        observations: 'Observación de prueba.',
      },
    ];
    mocks.getRoutineApi.mockReturnValue(
      createMockApi({ listValidations: vi.fn().mockResolvedValue(validations) }),
    );

    const { result } = renderHook(() => useRoutineValidations(1001), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.data).toEqual(validations);
    expect(mocks.getRoutineApi().listValidations).toHaveBeenCalledWith(1001);
  });

  it('does not call the API when id is invalid', () => {
    renderHook(() => useRoutineValidations(0), {
      wrapper: createWrapper(),
    });

    expect(mocks.getRoutineApi).not.toHaveBeenCalled();
  });
});

describe('useReviewRoutine', () => {
  it('submits a review decision', async () => {
    const output = {
      idValidation: 6001,
      idRoutine: 1001,
      idReviewer: 20,
      decision: 'APPROVED',
      validationDate: '2026-11-27',
      routineStatus: 'APPROVED',
    };
    mocks.getRoutineApi.mockReturnValue(
      createMockApi({ reviewRoutine: vi.fn().mockResolvedValue(output) }),
    );

    const { result } = renderHook(() => useReviewRoutine(), {
      wrapper: createWrapper(),
    });

    await result.current.mutateAsync({
      id: 1001,
      input: { decision: 'APPROVED', observations: '' },
    });

    expect(mocks.getRoutineApi().reviewRoutine).toHaveBeenCalledWith(1001, {
      decision: 'APPROVED',
      observations: '',
    });
    expect(result.current.isPending).toBe(false);
  });
});

describe('useReplaceRoutine', () => {
  it('requests a successor routine', async () => {
    const output = {
      idReplacedRoutine: 1001,
      replacedStatus: 'REPLACED',
      idSuccessorRoutine: 2001,
      idRoutineOrigin: 1001,
      idWorkoutProgram: 1,
      idTrainerCreator: 10,
      successorStatus: 'PENDING_REVIEW',
      creationDate: '2026-11-27',
    };
    mocks.getRoutineApi.mockReturnValue(
      createMockApi({ replaceRoutine: vi.fn().mockResolvedValue(output) }),
    );

    const { result } = renderHook(() => useReplaceRoutine(), {
      wrapper: createWrapper(),
    });

    await result.current.mutateAsync({
      id: 1001,
      input: {
        strategyName: 'balanced',
        totalExercises: 8,
        targetIntensity: 'MEDIO',
        exerciseTypeProportions: { fuerza: 60, cardio: 20, flexibilidad: 20 },
      },
    });

    expect(mocks.getRoutineApi().replaceRoutine).toHaveBeenCalledWith(1001, {
      strategyName: 'balanced',
      totalExercises: 8,
      targetIntensity: 'MEDIO',
      exerciseTypeProportions: { fuerza: 60, cardio: 20, flexibilidad: 20 },
    });
    expect(result.current.isPending).toBe(false);
  });
});

describe('useResubmitRoutine', () => {
  it('resubmits a rejected routine for new review', async () => {
    const output = {
      idRoutine: 1004,
      status: 'PENDING_REVIEW',
    };
    mocks.getRoutineApi.mockReturnValue(
      createMockApi({ resubmitRoutine: vi.fn().mockResolvedValue(output) }),
    );

    const { result } = renderHook(() => useResubmitRoutine(), {
      wrapper: createWrapper(),
    });

    await result.current.mutateAsync({
      id: 1004,
      input: { id: 1004, observations: '' },
    });

    expect(mocks.getRoutineApi().resubmitRoutine).toHaveBeenCalledWith(1004, {
      id: 1004,
      observations: '',
    });
    expect(result.current.isPending).toBe(false);
  });
});
