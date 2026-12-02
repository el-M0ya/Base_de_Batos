import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../shared/api/apiError';

const { get } = vi.hoisted(() => ({
  get: vi.fn(),
}));

vi.mock('../../shared/api/httpClient', () => ({
  httpClient: { get },
}));

import { routineApi } from './routineApi';

describe('routineApi', () => {
  beforeEach(() => {
    get.mockReset();
  });

  it('maps program summaries and normalizes numeric and string identifiers', async () => {
    get.mockResolvedValueOnce([
      {
        id_routine: 41,
        id_workout_program: '12',
        id_trainer_creator: 7,
        creation_date: '2026-03-01',
        status: 'APPROVED',
      },
    ]);

    await expect(routineApi.listByProgram(12)).resolves.toEqual([
      {
        routineId: '41',
        trainingProgramId: '12',
        trainerCreatorId: '7',
        creationDate: '2026-03-01',
        status: 'APPROVED',
      },
    ]);
    expect(get).toHaveBeenCalledWith('/training-programs/12/routines');
  });

  it('keeps permitted routines created by other trainers in the program response', async () => {
    get.mockResolvedValueOnce([
      {
        id_routine: 41,
        id_workout_program: 12,
        id_trainer_creator: 7,
        creation_date: '2026-03-01',
        status: 'APPROVED',
      },
      {
        id_routine: 42,
        id_workout_program: 12,
        id_trainer_creator: 9,
        creation_date: '2026-03-02',
        status: 'PENDING_REVIEW',
      },
    ]);

    await expect(routineApi.listByProgram(12)).resolves.toMatchObject([
      { routineId: '41', trainerCreatorId: '7' },
      { routineId: '42', trainerCreatorId: '9' },
    ]);
  });

  it('maps authorized training programs and normalizes their identifiers', async () => {
    get.mockResolvedValueOnce([
      { id_workout_program: 12, name: 'Fuerza' },
      { id_workout_program: '24', name: 'Movilidad' },
    ]);

    await expect(routineApi.listAuthorizedPrograms()).resolves.toEqual([
      { id: '12', name: 'Fuerza' },
      { id: '24', name: 'Movilidad' },
    ]);
    expect(get).toHaveBeenCalledWith('/training-programs/authorized');
  });

  it('maps detail parameters, exercise composition and nested structure blocks', async () => {
    get.mockResolvedValueOnce({
      id_routine: '41',
      id_workout_program: 12,
      id_trainer_creator: '7',
      creation_date: '2026-03-01',
      status: 'APPROVED',
      parameters: {
        total_exercises: 1,
        intensity_level: 'HIGH',
        cardio_ratio: '25.50',
        strength_ratio: '74.50',
        flexibility_ratio: '0',
        covered_muscle_group_ids: [3, '4'],
      },
      composition: [
        {
          id_exercise: 99,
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
                block_type: 'CIRCUIT',
                order: 1,
                children: [
                  {
                    block_type: 'SET',
                    order: 1,
                    id_exercise: 99,
                    sets: 3,
                    repetitions: 8,
                    rest_seconds: 30,
                    notes: 'Mantener la técnica.',
                    children: [
                      {
                        block_type: 'EXERCISE',
                        order: 1,
                        id_exercise: '99',
                        children: [
                          {
                            block_type: 'REST',
                            order: 1,
                            duration_seconds: 60,
                            children: [],
                          },
                        ],
                      },
                    ],
                  },
                ],
              },
            ],
          },
          {
            block_type: 'REST',
            order: 2,
            rest_seconds: 0,
            children: [],
          },
        ],
      },
    });

    await expect(routineApi.getById('41')).resolves.toEqual({
      routineId: '41',
      trainingProgramId: '12',
      trainerCreatorId: '7',
      creationDate: '2026-03-01',
      status: 'APPROVED',
      parameters: {
        totalExercises: 1,
        intensityLevel: 'HIGH',
        cardioRatio: '25.50',
        strengthRatio: '74.50',
        flexibilityRatio: '0',
        coveredMuscleGroupIds: ['3', '4'],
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
            blockType: 'WARM_UP',
            order: 1,
            children: [
              {
                blockType: 'CIRCUIT',
                order: 1,
                children: [
                  {
                    blockType: 'SET',
                    order: 1,
                    exerciseId: '99',
                    sets: 3,
                    repetitions: 8,
                    restSeconds: 30,
                    notes: 'Mantener la técnica.',
                    children: [
                      {
                        blockType: 'EXERCISE',
                        order: 1,
                        exerciseId: '99',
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
                ],
              },
            ],
          },
          {
            blockType: 'REST',
            order: 2,
            restSeconds: 0,
            children: [],
          },
        ],
      },
    });
    expect(get).toHaveBeenCalledWith('/routines/41');
  });

  it('propagates HTTP errors without replacing them', async () => {
    const error = new ApiError(403, 'No autorizado.', 'FORBIDDEN');
    get.mockRejectedValueOnce(error);

    await expect(routineApi.getById(41)).rejects.toBe(error);
  });

  it('propagates a forbidden program-routine response without replacing it', async () => {
    const error = new ApiError(403, 'No autorizado para consultar el programa.', 'FORBIDDEN');
    get.mockRejectedValueOnce(error);

    await expect(routineApi.listByProgram(12)).rejects.toBe(error);
  });

  it('propagates authorized-program HTTP errors without replacing them', async () => {
    const error = new ApiError(403, 'No autorizado.', 'FORBIDDEN');
    get.mockRejectedValueOnce(error);

    await expect(routineApi.listAuthorizedPrograms()).rejects.toBe(error);
  });

  it('rejects unexpected structure block types rather than returning an undefined block', async () => {
    get.mockResolvedValueOnce({
      id_routine: 41,
      id_workout_program: 12,
      id_trainer_creator: 7,
      creation_date: '2026-03-01',
      status: 'APPROVED',
      parameters: {
        total_exercises: 0,
        intensity_level: 'LOW',
        cardio_ratio: '0',
        strength_ratio: '0',
        flexibility_ratio: '0',
        covered_muscle_group_ids: [],
      },
      composition: [],
      structure: {
        blocks: [{ block_type: 'UNEXPECTED', order: 1, children: [] }],
      },
    });

    await expect(routineApi.getById(41)).rejects.toThrow(
      'La respuesta de rutinas contiene un tipo de bloque no reconocido.',
    );
  });
});
