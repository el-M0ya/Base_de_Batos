import { ApiError } from '../../../shared/api/apiError';
import type { TrainingSession, TrainingSessionApi } from './types';

const SIMULATED_DELAY_MS = 300;

interface MockState {
  sessions: TrainingSession[];
  nextSessionId: number;
}

let state: MockState = createInitialState();

function createInitialState(): MockState {
  return {
    nextSessionId: 18,
    sessions: [
      {
        id: '16',
        assignmentId: 'assignment-41',
        sessionDate: '2026-12-02',
        startTime: '18:00',
        endTime: '19:00',
        intensityPerceived: 7,
        completed: true,
        observations: 'Terminada sin molestias.',
      },
      {
        id: '17',
        assignmentId: 'assignment-41',
        sessionDate: '2026-12-05',
        startTime: '19:00',
        endTime: '20:10',
        intensityPerceived: 8,
        completed: true,
        observations: 'Buen esfuerzo.',
      },
    ],
  };
}

/** Resolves a mock value after the demo network delay. */
function resolve<T>(value: T): Promise<T> {
  return new Promise((resolvePromise) =>
    setTimeout(() => resolvePromise(value), SIMULATED_DELAY_MS),
  );
}

/** Copies one session so callers cannot mutate the mock store. */
function copySession(session: TrainingSession): TrainingSession {
  return { ...session };
}

/** Normalizes optional observations in the same way as the backend. */
function normalizedObservations(value: string | undefined): string | undefined {
  const normalized = value?.trim();
  return normalized === undefined || normalized === '' ? undefined : normalized;
}

/** In-memory implementation of the training-session API used by mock and tests. */
export const trainingSessionApiMock: TrainingSessionApi = {
  /** Lists sessions for the requested assignment. */
  async listForAssignment(assignmentId) {
    return resolve(
      state.sessions
        .filter((session) => session.assignmentId === assignmentId)
        .map(copySession)
        .sort((left, right) => right.sessionDate.localeCompare(left.sessionDate)),
    );
  },

  /** Registers a session and adds it to the mock store. */
  async register(assignmentId, input) {
    await new Promise((resolvePromise) => setTimeout(resolvePromise, SIMULATED_DELAY_MS));

    if (
      !Number.isInteger(input.intensityPerceived) ||
      input.intensityPerceived < 1 ||
      input.intensityPerceived > 10
    ) {
      throw new ApiError(
        422,
        'The perceived intensity must be an integer between 1 and 10.',
        'VALIDATION_ERROR',
      );
    }

    if (input.endTime < input.startTime) {
      throw new ApiError(422, 'The end time cannot precede the start time.', 'INVALID_INPUT');
    }

    if (
      state.sessions.some(
        (session) =>
          session.assignmentId === assignmentId && session.sessionDate === input.sessionDate,
      )
    ) {
      throw new ApiError(
        409,
        'A session already exists for this assignment on this date.',
        'DUPLICATE_RESOURCE',
      );
    }

    const observations = normalizedObservations(input.observations);
    const created: TrainingSession = {
      id: String(state.nextSessionId),
      assignmentId,
      sessionDate: input.sessionDate,
      startTime: input.startTime,
      endTime: input.endTime,
      intensityPerceived: input.intensityPerceived,
      completed: input.completed,
      ...(observations !== undefined ? { observations } : {}),
    };
    state = {
      sessions: [...state.sessions, created],
      nextSessionId: state.nextSessionId + 1,
    };
    return copySession(created);
  },
};

/** Restores the in-memory training-session data between tests. */
export function resetTrainingSessionApiMock(): void {
  state = createInitialState();
}
