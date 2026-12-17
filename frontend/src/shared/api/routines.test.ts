import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from './apiError';

const { get, post } = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
}));

vi.mock('./httpClient', () => ({
  httpClient: { get, post },
}));

import { httpClient } from './httpClient';
import { routineApi } from './routines';

describe('shared routine API', () => {
  beforeEach(() => {
    get.mockReset();
    post.mockReset();
  });

  it('loads authorized programs and routines by program using shared identifiers', async () => {
    get
      .mockResolvedValueOnce([{ id_workout_program: '12', name: 'Fuerza' }])
      .mockResolvedValueOnce([
        {
          id_routine: '41',
          name: '  Fuerza A ',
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
        name: 'Fuerza A',
        idWorkoutProgram: 12,
        idTrainerCreator: 7,
        creationDate: '2026-03-01',
        status: 'APPROVED',
      },
    ]);
    expect(get).toHaveBeenNthCalledWith(1, '/training-programs/authorized');
    expect(get).toHaveBeenNthCalledWith(2, '/training-programs/12/routines');
  });

  it('names a routine "Rutina #id" while the backend sends no name (issue #241)', async () => {
    get.mockResolvedValueOnce([
      {
        id_routine: 41,
        id_workout_program: 12,
        id_trainer_creator: 7,
        creation_date: '2026-03-01',
        status: 'PENDING_REVIEW',
      },
    ]);

    const [routine] = await routineApi.listPending();

    expect(routine?.name).toBe('Rutina #41');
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

  it('maps the routine lineage of the detail response (RF-27)', async () => {
    const detail = {
      id_workout_program: 12,
      id_trainer_creator: 7,
      creation_date: '2026-03-01',
      parameters: {
        total_exercises: 0,
        intensity_level: 'HIGH',
        cardio_ratio: '0',
        strength_ratio: '1',
        flexibility_ratio: '0',
        covered_muscle_group_ids: [],
      },
      composition: [],
      structure: { blocks: [] },
    };
    get
      .mockResolvedValueOnce({
        ...detail,
        id_routine: 41,
        status: 'REPLACED',
        id_routine_origin: '40',
        id_successor_routine: 42,
      })
      .mockResolvedValueOnce({
        ...detail,
        id_routine: 43,
        status: 'APPROVED',
        id_routine_origin: null,
        id_successor_routine: null,
      });

    await expect(routineApi.getRoutine(41)).resolves.toMatchObject({
      idRoutineOrigin: 40,
      idSuccessorRoutine: 42,
    });
    const original = await routineApi.getRoutine(43);
    expect(original).not.toHaveProperty('idRoutineOrigin');
    expect(original).not.toHaveProperty('idSuccessorRoutine');
  });

  it('loads the authenticated client active routine and maps its nested blocks', async () => {
    get.mockResolvedValueOnce({
      id_routine: 51,
      id_workout_program: 12,
      id_trainer_creator: 7,
      creation_date: '2026-06-01',
      status: 'APPROVED',
      parameters: {
        total_exercises: 1,
        intensity_level: 'HIGH',
        cardio_ratio: '25.00',
        strength_ratio: '75.00',
        flexibility_ratio: '0.00',
        covered_muscle_group_ids: [3],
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
            block_type: 'CIRCUIT',
            order: 1,
            rounds: 2,
            rest_between_rounds_sec: 60,
            children: [
              {
                block_type: 'SET',
                order: 1,
                id_exercise: 99,
                sets: 3,
                repetitions: 8,
                rest_seconds: 45,
                children: [],
              },
            ],
          },
        ],
      },
    });

    await expect(routineApi.getActiveRoutineForClient('401')).resolves.toMatchObject({
      id: 51,
      parameters: {
        cardioRatio: 25,
        strengthRatio: 75,
        coveredMuscleGroupIds: [3],
      },
      composition: [{ idExercise: 99, executionOrder: 1, restSeconds: 45 }],
      structure: {
        blocks: [
          {
            type: 'CIRCUIT',
            rounds: 2,
            restBetweenRoundsSec: 60,
            blocks: [{ type: 'SET', exerciseId: 99, restSec: 45 }],
          },
        ],
      },
    });
    expect(get).toHaveBeenCalledWith('/assignments/clients/401/active-routine');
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

  it('keeps the generation flag of authorized programs when the backend sends it', async () => {
    get.mockResolvedValueOnce([
      { id_workout_program: 12, name: 'Fuerza', can_generate: true },
      { id_workout_program: 13, name: 'Movilidad', can_generate: false },
    ]);

    await expect(routineApi.listAuthorizedPrograms()).resolves.toEqual([
      { id: 12, name: 'Fuerza', canGenerate: true },
      { id: 13, name: 'Movilidad', canGenerate: false },
    ]);
  });

  it('requests a replacement sending the percentages as exact fractions', async () => {
    post.mockResolvedValueOnce({
      id_replaced_routine: 50,
      replaced_status: 'REPLACED',
      id_successor_routine: 51,
      successor_name: 'Fuerza A',
      id_routine_origin: 50,
      id_workout_program: 12,
      id_trainer_creator: 7,
      successor_status: 'DRAFT',
      creation_date: '2026-12-17',
    });

    const output = await routineApi.replaceRoutine(50, {
      strategyName: 'balanced',
      totalExercises: 6,
      targetIntensity: 'alto',
      exerciseTypeProportions: { fuerza: 50, cardio: 25, flexibilidad: 25 },
    });

    expect(post).toHaveBeenCalledWith('/routines/50/replacement', {
      strategy_name: 'balanced',
      total_exercises: 6,
      target_intensity: 'alto',
      exercise_type_proportions: { fuerza: '0.50', cardio: '0.25', flexibilidad: '0.25' },
    });
    expect(output).toMatchObject({ idSuccessorRoutine: 51, successorStatus: 'DRAFT' });
  });

  it('generates a routine sending the proportions as exact fractions', async () => {
    post.mockResolvedValueOnce({
      id_routine: 50,
      name: 'Fuerza A',
      id_workout_program: 12,
      id_trainer_creator: 7,
      creation_date: '2026-12-05',
      status: 'PENDING_REVIEW',
      parameters: {
        total_exercises: 1,
        intensity_level: 'MEDIUM',
        cardio_ratio: '35.00',
        strength_ratio: '50.00',
        flexibility_ratio: '15.00',
        covered_muscle_group_ids: [3],
      },
      composition: [
        { id_exercise: 99, execution_order: 1, sets: 3, repetitions: 10, rest_seconds: 60 },
      ],
      structure: { blocks: [] },
    });

    const routine = await routineApi.generateRoutine({
      name: 'Fuerza A',
      programId: 12,
      totalExercises: 1,
      targetIntensity: 'medio',
      proportions: { fuerza: 50, cardio: 35, flexibilidad: 15 },
    });

    expect(post).toHaveBeenCalledWith('/routines', {
      name: 'Fuerza A',
      id_workout_program: 12,
      total_exercises: 1,
      target_intensity: 'medio',
      exercise_type_proportions: { fuerza: '0.50', cardio: '0.35', flexibilidad: '0.15' },
    });
    expect(routine).toMatchObject({
      id: 50,
      name: 'Fuerza A',
      status: 'PENDING_REVIEW',
      parameters: { strengthRatio: 50, cardioRatio: 35, flexibilityRatio: 15 },
      composition: [{ idExercise: 99, sets: 3, repetitions: 10, restSeconds: 60 }],
    });
  });

  it('sends a draft to review with POST /routines/{id}/submit-for-review', async () => {
    const post = vi
      .spyOn(httpClient, 'post')
      .mockResolvedValue({ id_routine: 3001, status: 'PENDING_REVIEW' });

    const output = await routineApi.submitForReview(3001);

    expect(post).toHaveBeenCalledWith('/routines/3001/submit-for-review');
    expect(output).toEqual({ idRoutine: 3001, status: 'PENDING_REVIEW' });
  });

  it('resubmits a rejected routine and maps the snake_case answer', async () => {
    const post = vi
      .spyOn(httpClient, 'post')
      .mockResolvedValue({ id_routine: 1004, status: 'PENDING_REVIEW' });

    const output = await routineApi.resubmitRoutine(1004, { id: 1004 });

    expect(post).toHaveBeenCalledWith('/routines/1004/resubmit', {});
    expect(output).toEqual({ idRoutine: 1004, status: 'PENDING_REVIEW' });
  });
});
