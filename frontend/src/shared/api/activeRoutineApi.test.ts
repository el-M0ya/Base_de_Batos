import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from './apiError';
import { httpClient } from './httpClient';
import { activeRoutineApi, toActiveRoutine, type RawActiveRoutine } from './activeRoutineApi';

/** Active routine as the backend sends it, with the composition out of order. */
const rawRoutine: RawActiveRoutine = {
  id_routine: 41,
  name: 'Cuerpo completo',
  id_workout_program: 3,
  parameters: { intensity_level: 'HIGH' },
  composition: [
    { id_exercise: 12, execution_order: 2, sets: 3, repetitions: 8, rest_seconds: 120 },
    { id_exercise: 10, execution_order: 1, sets: 4, repetitions: 10, rest_seconds: 90 },
  ],
};
const assignments = [{ id_routine: 41, assignment_date: '2026-12-02', end_date: null }];
const programs = [{ id_workout_program: 3, name: 'Fuerza y potencia' }];
const exercises = [
  { id_exercise: 10, name: 'Sentadilla con barra' },
  { id_exercise: 12, name: 'Peso muerto rumano' },
];

afterEach(() => {
  vi.restoreAllMocks();
});

describe('toActiveRoutine', () => {
  it('joins the dates, the program name and the exercise names, in execution order', () => {
    expect(toActiveRoutine(rawRoutine, assignments, programs, exercises)).toEqual({
      routineId: '41',
      name: 'Cuerpo completo',
      programName: 'Fuerza y potencia',
      intensity: 'HIGH',
      startDate: '2026-12-02',
      endDate: null,
      exercises: [
        {
          order: 1,
          exerciseId: '10',
          name: 'Sentadilla con barra',
          sets: 4,
          repetitions: 10,
          restSeconds: 90,
        },
        {
          order: 2,
          exerciseId: '12',
          name: 'Peso muerto rumano',
          sets: 3,
          repetitions: 8,
          restSeconds: 120,
        },
      ],
    });
  });

  it('falls back to references when a name or the assignment is missing', () => {
    const routine = toActiveRoutine(rawRoutine, [], [], []);

    expect(routine.programName).toBe('Programa #3');
    expect(routine.exercises.map((exercise) => exercise.name)).toEqual([
      'Ejercicio #10',
      'Ejercicio #12',
    ]);
    expect(routine.startDate).toBeNull();
  });
});

describe('activeRoutineApi', () => {
  it('reads the routine and then the three lists it needs', async () => {
    const get = vi.spyOn(httpClient, 'get').mockImplementation((path: string) => {
      const responses: Record<string, unknown> = {
        '/assignments/clients/5/active-routine': rawRoutine,
        '/assignments/client/5': assignments,
        '/training-programs': programs,
        '/exercises': exercises,
      };
      return Promise.resolve(responses[path]);
    });

    const routine = await activeRoutineApi.getActiveRoutine('5');

    expect(routine?.programName).toBe('Fuerza y potencia');
    expect(get).toHaveBeenCalledTimes(4);
  });

  it('returns null when the client has no active routine (404)', async () => {
    const get = vi.spyOn(httpClient, 'get').mockRejectedValue(new ApiError(404, 'Not found'));

    await expect(activeRoutineApi.getActiveRoutine('5')).resolves.toBeNull();
    expect(get).toHaveBeenCalledTimes(1);
  });

  it('rethrows any other error', async () => {
    vi.spyOn(httpClient, 'get').mockRejectedValue(new ApiError(500, 'Server error'));

    await expect(activeRoutineApi.getActiveRoutine('5')).rejects.toThrow('Server error');
  });
});
