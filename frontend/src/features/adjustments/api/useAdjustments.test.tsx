import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RoutineApi } from '../../../shared/api/routines';
import type { Routine } from '../../../shared/types/routine';
import type { AdjustmentApi, AdjustmentRequest } from './types';

const mocks = vi.hoisted(() => ({
  getAdjustmentApi: vi.fn(),
  getRoutineApi: vi.fn(),
  create: vi.fn(),
  resolve: vi.fn(),
  getActiveRoutineForClient: vi.fn(),
}));

vi.mock('./adjustmentApiSelector', () => ({
  getAdjustmentApi: mocks.getAdjustmentApi,
}));

vi.mock('../../../shared/api/routinesApiSelector', () => ({
  getRoutineApi: mocks.getRoutineApi,
}));

import { useCreateAdjustmentRequest, useResolveAdjustmentRequest } from './useAdjustments';
import { useClientActiveRoutine } from '../../routines/api/useRoutines';

const clientId = 'client-from-resolution-response';
const otherClientId = 'unrelated-client';
const trainerId = 'trainer-acting-on-request';
const requestId = 'adjustment-request-1';

const oldRoutine: Routine = {
  id: 21,
  name: 'Rutina demo 21',
  idWorkoutProgram: 12,
  idTrainerCreator: 7,
  creationDate: '2026-03-01',
  status: 'APPROVED',
  parameters: {
    totalExercises: 1,
    intensityLevel: 'HIGH',
    cardioRatio: 0,
    strengthRatio: 100,
    flexibilityRatio: 0,
    coveredMuscleGroupIds: [],
  },
  composition: [{ idExercise: 99, executionOrder: 1, sets: 3, repetitions: 8, restSeconds: 45 }],
  structure: { blocks: [] },
};

const newRoutine: Routine = {
  ...oldRoutine,
  id: 22,
  creationDate: '2026-03-02',
};

const otherClientRoutine: Routine = {
  ...oldRoutine,
  id: 31,
};

const resolvedRequest: AdjustmentRequest = {
  id: requestId,
  clientId,
  clientName: 'Cliente',
  routineId: '21',
  routineName: 'Rutina anterior',
  trainerId,
  trainerName: 'Entrenador',
  reason: 'Necesito un ajuste.',
  requestDate: '2026-03-01',
  status: 'RESOLVED',
  result: {
    description: 'Se reduce el volumen.',
    responseDate: '2026-03-02',
    resolverTrainerId: trainerId,
    resolverTrainerName: 'Entrenador',
    resultingRoutineId: '22',
    resultingRoutineName: 'Rutina ajustada',
  },
};

const pendingRequest: AdjustmentRequest = { ...resolvedRequest, status: 'PENDING' };
delete pendingRequest.result;

function createRoutineApi(): RoutineApi {
  return {
    listAuthorizedPrograms: vi.fn(),
    listByProgram: vi.fn(),
    listPending: vi.fn(),
    listByCreator: vi.fn(),
    getRoutine: vi.fn(),
    getActiveRoutineForClient: mocks.getActiveRoutineForClient,
    generateRoutine: vi.fn(),
    reviewRoutine: vi.fn(),
    replaceRoutine: vi.fn(),
    listValidations: vi.fn(),
    resubmitRoutine: vi.fn(),
    submitForReview: vi.fn(),
  };
}

function createAdjustmentApi(): AdjustmentApi {
  return {
    listForClient: vi.fn(),
    listForTrainer: vi.fn(),
    getRequestOptions: vi.fn(),
    getOriginalComposition: vi.fn(),
    create: mocks.create,
    resolve: mocks.resolve,
  };
}

function createQueryClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 30_000 } },
  });
}

function createWrapper(queryClient: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  };
}

afterEach(cleanup);

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getAdjustmentApi.mockReturnValue(createAdjustmentApi());
  mocks.getRoutineApi.mockReturnValue(createRoutineApi());
  mocks.create.mockResolvedValue(pendingRequest);
  mocks.resolve.mockResolvedValue(resolvedRequest);
  let affectedClientFetches = 0;
  mocks.getActiveRoutineForClient.mockImplementation((requestedClientId: string) => {
    if (requestedClientId !== clientId) {
      return Promise.resolve(otherClientRoutine);
    }
    affectedClientFetches += 1;
    return Promise.resolve(affectedClientFetches === 1 ? oldRoutine : newRoutine);
  });
});

describe('adjustment mutations and client active-routine cache', () => {
  it('refreshes only the affected client active routine after successful resolution', async () => {
    const queryClient = createQueryClient();
    const wrapper = createWrapper(queryClient);
    const activeRoutine = renderHook(() => useClientActiveRoutine(clientId), { wrapper });
    const otherActiveRoutine = renderHook(() => useClientActiveRoutine(otherClientId), { wrapper });
    const resolveRequest = renderHook(() => useResolveAdjustmentRequest(trainerId), { wrapper });

    await waitFor(() => expect(activeRoutine.result.current.data).toEqual(oldRoutine));
    await waitFor(() => expect(otherActiveRoutine.result.current.data).toEqual(otherClientRoutine));

    await act(async () => {
      await resolveRequest.result.current.mutateAsync({
        requestId,
        input: {
          description: 'Se reduce el volumen.',
          composition: [
            {
              exerciseId: '99',
              exerciseName: 'Ejercicio',
              sets: 2,
              repetitions: 8,
              restSeconds: 45,
            },
          ],
        },
      });
    });

    await waitFor(() => expect(activeRoutine.result.current.data).toEqual(newRoutine));
    expect(otherActiveRoutine.result.current.data).toEqual(otherClientRoutine);
    expect(
      mocks.getActiveRoutineForClient.mock.calls.filter(
        ([requestedClientId]) => requestedClientId === clientId,
      ),
    ).toHaveLength(2);
    expect(
      mocks.getActiveRoutineForClient.mock.calls.filter(
        ([requestedClientId]) => requestedClientId === otherClientId,
      ),
    ).toHaveLength(1);
  });

  it('does not refresh the active routine when a client creates an adjustment request', async () => {
    const wrapper = createWrapper(createQueryClient());
    const activeRoutine = renderHook(() => useClientActiveRoutine(clientId), { wrapper });
    const createRequest = renderHook(() => useCreateAdjustmentRequest(clientId), { wrapper });

    await waitFor(() => expect(activeRoutine.result.current.data).toEqual(oldRoutine));

    await act(async () => {
      await createRequest.result.current.mutateAsync({
        routineId: '21',
        trainerId,
        reason: 'Necesito un ajuste.',
      });
    });

    expect(mocks.getActiveRoutineForClient).toHaveBeenCalledOnce();
    expect(activeRoutine.result.current.data).toEqual(oldRoutine);
  });

  it('does not refresh the active routine when resolving the request fails', async () => {
    mocks.resolve.mockRejectedValueOnce(new Error('No se pudo resolver la solicitud.'));
    const wrapper = createWrapper(createQueryClient());
    const activeRoutine = renderHook(() => useClientActiveRoutine(clientId), { wrapper });
    const resolveRequest = renderHook(() => useResolveAdjustmentRequest(trainerId), { wrapper });

    await waitFor(() => expect(activeRoutine.result.current.data).toEqual(oldRoutine));

    await act(async () => {
      await expect(
        resolveRequest.result.current.mutateAsync({
          requestId,
          input: { description: 'Ajuste', composition: [] },
        }),
      ).rejects.toThrow('No se pudo resolver la solicitud.');
    });

    expect(mocks.getActiveRoutineForClient).toHaveBeenCalledOnce();
    expect(activeRoutine.result.current.data).toEqual(oldRoutine);
  });
});
