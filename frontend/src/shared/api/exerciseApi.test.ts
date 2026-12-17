import { afterEach, describe, expect, it, vi } from 'vitest';
import { httpClient } from './httpClient';
import { exerciseApi } from './exerciseApi';

/** An exercise as the backend sends it. */
const rawExercise = {
  id_exercise: 12,
  name: 'Sentadilla',
  description: null,
  registration_date: '2026-12-15',
  exercise_type: 'fuerza',
  muscle_group_id: 3,
  muscle_group_name: 'Piernas',
  trainer_id: 4,
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('exerciseApi', () => {
  it('registers an exercise with a snake_case body and maps the answer', async () => {
    const post = vi.spyOn(httpClient, 'post').mockResolvedValue(rawExercise);

    const created = await exerciseApi.create({
      name: 'Sentadilla',
      muscleGroupId: '3',
      exerciseType: 'fuerza',
    });

    expect(post).toHaveBeenCalledWith('/exercises', {
      name: 'Sentadilla',
      muscle_group_id: 3,
      exercise_type: 'fuerza',
    });
    expect(created).toEqual({
      id: '12',
      name: 'Sentadilla',
      registrationDate: '2026-12-15',
      exerciseType: 'fuerza',
      muscleGroupId: '3',
      muscleGroupName: 'Piernas',
      trainerId: '4',
    });
  });

  it('sends the description only when there is one', async () => {
    const post = vi.spyOn(httpClient, 'post').mockResolvedValue(rawExercise);

    await exerciseApi.create({
      name: 'Sentadilla',
      description: 'Con barra.',
      muscleGroupId: '3',
      exerciseType: 'fuerza',
    });

    expect(post.mock.calls[0]?.[1]).toMatchObject({ description: 'Con barra.' });
  });

  it('loads the catalogs from /catalogs/exercises', async () => {
    const get = vi.spyOn(httpClient, 'get').mockResolvedValue({
      muscle_groups: [{ id_muscle_group: 3, name: 'Piernas' }],
      exercise_types: ['fuerza'],
    });

    const catalogs = await exerciseApi.getCatalogs();

    expect(get).toHaveBeenCalledWith('/catalogs/exercises');
    expect(catalogs.muscleGroups).toEqual([{ id: '3', name: 'Piernas', description: '' }]);
  });

  it('reclassifies with the snake_case body the backend requires', async () => {
    const put = vi.spyOn(httpClient, 'put').mockResolvedValue(rawExercise);

    await exerciseApi.updateClassification('12', {
      muscleGroupId: '3',
      exerciseType: 'cardio',
    });

    expect(put).toHaveBeenCalledWith('/exercises/12/classification', {
      muscle_group_id: 3,
      exercise_type: 'cardio',
    });
  });

  it('deletes with DELETE /exercises/{id}', async () => {
    const remove = vi.spyOn(httpClient, 'delete').mockResolvedValue(rawExercise);

    await exerciseApi.remove('12');

    expect(remove).toHaveBeenCalledWith('/exercises/12');
  });
});
