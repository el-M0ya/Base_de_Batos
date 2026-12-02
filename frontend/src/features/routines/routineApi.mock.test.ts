import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RoutineApi } from './types';

const { get } = vi.hoisted(() => ({
  get: vi.fn(),
}));

vi.mock('../../shared/api/httpClient', () => ({
  httpClient: { get },
}));

import { routineApi } from './routineApi';
import { routineApiMock } from './routineApi.mock';
import { getRoutineApi } from './routineApiSelector';

const apiImplementations: Array<{ name: string; api: RoutineApi }> = [
  { name: 'real', api: routineApi },
  { name: 'mock', api: routineApiMock },
];

const rawSummary = {
  id_routine: 41,
  id_workout_program: '12',
  id_trainer_creator: 7,
  creation_date: '2026-03-01',
  status: 'APPROVED',
};

const rawAuthorizedPrograms = [
  { id: '12', name: 'Fuerza' },
  { id: '20', name: 'Movilidad' },
];

const rawDetail = {
  ...rawSummary,
  parameters: {
    total_exercises: 1,
    intensity_level: 'HIGH',
    cardio_ratio: '25.50',
    strength_ratio: '74.50',
    flexibility_ratio: '0',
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
        block_type: 'SET',
        order: 1,
        id_exercise: 99,
        sets: 3,
        repetitions: 8,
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
};

describe('routine API implementations', () => {
  beforeEach(() => {
    get.mockReset();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each(apiImplementations)(
    '$name implements the shared list and detail contract',
    async ({ name, api }) => {
      if (name === 'real') {
        get
          .mockResolvedValueOnce(
            rawAuthorizedPrograms.map((program) => ({
              id_workout_program: program.id,
              name: program.name,
            })),
          )
          .mockResolvedValueOnce([rawSummary])
          .mockResolvedValueOnce(rawDetail);
      }

      await expect(api.listAuthorizedPrograms()).resolves.toEqual(rawAuthorizedPrograms);
      const summaries = await api.listByProgram(12);
      expect(summaries).toEqual([
        {
          routineId: '41',
          trainingProgramId: '12',
          trainerCreatorId: '7',
          creationDate: '2026-03-01',
          status: 'APPROVED',
        },
      ]);

      expect(summaries).toHaveLength(1);
      const summary = summaries[0];
      if (summary === undefined) throw new Error('The routine fixture was not returned.');

      const detail = await api.getById(summary.routineId);
      expect(detail).toMatchObject({
        routineId: summary.routineId,
        trainingProgramId: '12',
        trainerCreatorId: '7',
        parameters: {
          totalExercises: 1,
          cardioRatio: '25.50',
          coveredMuscleGroupIds: ['3'],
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
      });
      expect(detail.structure.blocks).toBeInstanceOf(Array);
      expect(detail.structure.blocks.every((block) => Array.isArray(block.children))).toBe(true);
    },
  );

  it('filters mock summaries by program and normalizes numeric program identifiers', async () => {
    const numericProgram = await routineApiMock.listByProgram(12);
    const stringProgram = await routineApiMock.listByProgram('12');

    expect(numericProgram).toHaveLength(1);
    expect(stringProgram).toEqual(numericProgram);
    await expect(routineApiMock.listByProgram(999)).resolves.toEqual([]);
  });

  it('returns only trainer-authorized program options from the mock', async () => {
    await expect(routineApiMock.listAuthorizedPrograms()).resolves.toEqual([
      { id: '12', name: 'Fuerza' },
      { id: '20', name: 'Movilidad' },
    ]);
  });

  it('returns a not-found ApiError for an unknown mock routine', async () => {
    await expect(routineApiMock.getById('999')).rejects.toMatchObject({
      status: 404,
      code: 'ROUTINE_NOT_FOUND',
    });
  });

  it('selects the mock implementation when configured explicitly', () => {
    vi.stubEnv('VITE_ROUTINE_API', 'mock');

    expect(getRoutineApi()).toBe(routineApiMock);
  });
});
