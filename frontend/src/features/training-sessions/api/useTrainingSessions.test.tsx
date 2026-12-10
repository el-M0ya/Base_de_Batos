import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { TrainingSession, TrainingSessionApi, TrainingSessionInput } from './types';

const mocks = vi.hoisted(() => ({
  getTrainingSessionApi: vi.fn(),
  listForAssignment: vi.fn(),
  register: vi.fn(),
}));

vi.mock('./trainingSessionApiSelector', () => ({
  getTrainingSessionApi: mocks.getTrainingSessionApi,
}));

import {
  trainingSessionKeys,
  useRegisterTrainingSession,
  useTrainingSessionHistory,
} from './useTrainingSessions';

const session: TrainingSession = {
  id: '17',
  assignmentId: '5',
  sessionDate: '2026-12-09',
  startTime: '18:00',
  endTime: '19:15',
  intensityPerceived: 8,
  completed: true,
  observations: 'Buena sesión',
};

function createApi(): TrainingSessionApi {
  return {
    listForAssignment: mocks.listForAssignment,
    register: mocks.register,
  };
}

function createWrapper(queryClient: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  };
}

afterEach(cleanup);

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getTrainingSessionApi.mockReturnValue(createApi());
  mocks.listForAssignment.mockResolvedValue([session]);
  mocks.register.mockResolvedValue(session);
});

describe('training session hooks', () => {
  it('uses an assignment-specific cache key', async () => {
    const queryClient = new QueryClient();
    const wrapper = createWrapper(queryClient);
    const history = renderHook(() => useTrainingSessionHistory('5'), { wrapper });

    await waitFor(() => expect(history.result.current.data).toEqual([session]));

    expect(trainingSessionKeys.history('5')).toEqual(['training-sessions', 'history', '5']);
  });

  it('does not query an empty or invalid assignment id', () => {
    const wrapper = createWrapper(new QueryClient());
    const missing = renderHook(() => useTrainingSessionHistory(null), { wrapper });

    expect(missing.result.current.fetchStatus).toBe('idle');
  });

  it('invalidates history after registering a session', async () => {
    const queryClient = new QueryClient();
    const wrapper = createWrapper(queryClient);
    const history = renderHook(() => useTrainingSessionHistory('5'), { wrapper });
    const registration = renderHook(() => useRegisterTrainingSession('5'), { wrapper });

    await waitFor(() => expect(history.result.current.data).toEqual([session]));
    mocks.listForAssignment.mockResolvedValue([
      session,
      { ...session, id: '18', sessionDate: '2026-12-10' },
    ]);

    const input: TrainingSessionInput = {
      sessionDate: '2026-12-10',
      startTime: '18:00',
      endTime: '19:15',
      intensityPerceived: 8,
      completed: true,
    };

    await act(async () => {
      await registration.result.current.mutateAsync(input);
    });

    await waitFor(() => expect(mocks.listForAssignment).toHaveBeenCalledTimes(2));
  });
});
