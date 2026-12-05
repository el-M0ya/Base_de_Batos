import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from './apiError';

const { get } = vi.hoisted(() => ({
  get: vi.fn(),
}));

vi.mock('./httpClient', () => ({
  httpClient: { get },
}));

import { routineApi } from './routines';

describe('shared routine API', () => {
  beforeEach(() => {
    get.mockReset();
  });

  it('loads authorized programs and routines by program using shared identifiers', async () => {
    get
      .mockResolvedValueOnce([{ id_workout_program: '12', name: 'Fuerza' }])
      .mockResolvedValueOnce([
        {
          id_routine: '41',
          id_workout_program: '12',
          id_trainer_creator: '7',
          creation_date: '2026-03-01',
          status: 'APPROVED',
        },
      ]);

    await expect(routineApi.listAuthorizedPrograms()).resolves.toEqual([
      { id: 12, name: 'Fuerza' },
    ]);
    await expect(routineApi.listByProgram(12)).resolves.toEqual([
      {
        id: 41,
        idWorkoutProgram: 12,
        idTrainerCreator: 7,
        creationDate: '2026-03-01',
        status: 'APPROVED',
      },
    ]);
    expect(get).toHaveBeenNthCalledWith(1, '/training-programs/authorized');
    expect(get).toHaveBeenNthCalledWith(2, '/training-programs/12/routines');
  });

  it('maps E6-05 detail responses to the shared routine model', async () => {
    get.mockResolvedValueOnce({
      id_routine: '41',
      id_workout_program: '12',
      id_trainer_creator: '7',
      creation_date: '2026-03-01',
      status: 'APPROVED',
      parameters: {
        total_exercises: 1,
        intensity_level: 'HIGH',
        cardio_ratio: '25.50',
        strength_ratio: '74.50',
        flexibility_ratio: '0',
        covered_muscle_group_ids: ['3'],
      },
      composition: [
        {
          id_exercise: '99',
          execution_order: 1,
          sets: 3,
          repetitions: 8,
          rest_seconds: 45,
        },
      ],
      structure: {
        blocks: [
          {
            block_type: 'WARM_UP',
            order: 1,
            children: [
              {
                block_type: 'SET',
                order: 1,
                id_exercise: '99',
                sets: 3,
                repetitions: 8,
                rest_seconds: 45,
                notes: 'Mantener la técnica.',
                children: [],
              },
            ],
          },
        ],
      },
    });

    await expect(routineApi.getRoutine(41)).resolves.toMatchObject({
      id: 41,
      idWorkoutProgram: 12,
      idTrainerCreator: 7,
      parameters: {
        cardioRatio: 25.5,
        strengthRatio: 74.5,
        coveredMuscleGroupIds: [3],
      },
      composition: [{ idExercise: 99 }],
      structure: {
        blocks: [
          {
            type: 'WARM_UP',
            blocks: [
              {
                type: 'SET',
                exerciseId: 99,
                restSec: 45,
                notes: 'Mantener la técnica.',
              },
            ],
          },
        ],
      },
    });
    expect(get).toHaveBeenCalledWith('/routines/41');
  });

  it('preserves HTTP errors from the shared endpoints', async () => {
    const error = new ApiError(403, 'No autorizado.', 'FORBIDDEN');
    get.mockRejectedValueOnce(error);

    await expect(routineApi.listByProgram(12)).rejects.toBe(error);
  });

  it('rejects invalid identifiers in routine summaries', async () => {
    get.mockResolvedValueOnce([
      {
        id_routine: 'invalid',
        id_workout_program: 12,
        id_trainer_creator: 7,
        creation_date: '2026-03-01',
        status: 'APPROVED',
      },
    ]);

    await expect(routineApi.listByProgram(12)).rejects.toThrow(
      'La respuesta de rutinas contiene un identificador inválido: id_routine.',
    );
  });
});
