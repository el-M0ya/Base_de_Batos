import { beforeEach, describe, expect, it, vi } from 'vitest';

const { get } = vi.hoisted(() => ({ get: vi.fn() }));

vi.mock('../../../shared/api/httpClient', () => ({ httpClient: { get } }));

import { routineGenerationApi } from './routineGenerationApi';
import { routineGenerationApiMock } from './routineGenerationApi.mock';

describe('routine generation lookups', () => {
  beforeEach(() => {
    get.mockReset();
  });

  it('reads the muscle groups from the program detail', async () => {
    get.mockResolvedValueOnce({
      id_workout_program: 12,
      name: 'Fuerza',
      objective: 'Ganar fuerza',
      muscle_group_ids: [1, 3],
      muscle_groups: [
        { id_muscle_group: 1, name: 'Pecho' },
        { id_muscle_group: '3', name: 'Piernas' },
      ],
    });

    await expect(routineGenerationApi.listProgramMuscleGroups(12)).resolves.toEqual([
      { id: 1, name: 'Pecho' },
      { id: 3, name: 'Piernas' },
    ]);
    expect(get).toHaveBeenCalledWith('/training-programs/12');
  });

  it('indexes exercise names by id', async () => {
    get.mockResolvedValueOnce([
      { id_exercise: 7, name: 'Remo con barra', exercise_type: 'fuerza' },
      { id_exercise: '9', name: 'Saltos al cajón', exercise_type: 'cardio' },
    ]);

    const names = await routineGenerationApi.getExerciseNames();

    expect(get).toHaveBeenCalledWith('/exercises');
    expect(names.get(7)).toBe('Remo con barra');
    expect(names.get(9)).toBe('Saltos al cajón');
  });

  it('serves the same demo catalog in memory', async () => {
    await expect(routineGenerationApiMock.listProgramMuscleGroups(3)).resolves.toEqual([]);
    await expect(routineGenerationApiMock.listProgramMuscleGroups(99)).rejects.toMatchObject({
      status: 404,
    });
    expect((await routineGenerationApiMock.getExerciseNames()).get(101)).toBe(
      'Press de banca con barra',
    );
  });
});
