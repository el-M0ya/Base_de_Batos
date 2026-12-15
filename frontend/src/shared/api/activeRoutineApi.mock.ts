import type { ActiveRoutine, ActiveRoutineApi } from '../types/activeRoutine';

/** Demo client of the in-memory auth API (`client@forjafit.demo`). */
const DEMO_CLIENT_ID = 'user-client@forjafit.demo';

/** Simulated network delay, in milliseconds. */
const SIMULATED_DELAY_MS = 300;

const DEMO_ROUTINE: ActiveRoutine = {
  routineId: '41',
  name: 'Cuerpo completo · nivel medio',
  programName: 'Fuerza y potencia',
  intensity: 'MEDIUM',
  startDate: '2026-12-02',
  endDate: null,
  exercises: [
    { name: 'Sentadilla con barra', sets: 4, repetitions: 10, restSeconds: 90 },
    { name: 'Press de banca', sets: 4, repetitions: 10, restSeconds: 90 },
    { name: 'Remo con barra', sets: 4, repetitions: 10, restSeconds: 90 },
    { name: 'Peso muerto rumano', sets: 3, repetitions: 8, restSeconds: 120 },
    { name: 'Plancha', sets: 3, repetitions: 1, restSeconds: 60 },
    { name: 'Estiramiento de isquiotibiales', sets: 2, repetitions: 1, restSeconds: 30 },
  ].map((exercise, index) => ({ ...exercise, order: index + 1, exerciseId: String(index + 1) })),
};

/**
 * In-memory active routine API for the demo and the tests.
 *
 * @remarks
 * Only the demo client has a routine; any other client gets `null`, the same
 * as the backend's 404.
 */
export const activeRoutineApiMock: ActiveRoutineApi = {
  /** Returns the demo routine for the demo client and `null` for anyone else. */
  getActiveRoutine(clientId) {
    // A copy, so callers can never change the demo data.
    const routine =
      clientId === DEMO_CLIENT_ID
        ? { ...DEMO_ROUTINE, exercises: DEMO_ROUTINE.exercises.map((item) => ({ ...item })) }
        : null;
    return new Promise((resolve) => setTimeout(() => resolve(routine), SIMULATED_DELAY_MS));
  },
};
