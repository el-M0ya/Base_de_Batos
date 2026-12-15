import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ApiError } from '../../../shared/api/apiError';
import { DEMO_EXERCISES } from '../../../shared/api/routineCatalog.mock';
import { routineApiMock } from '../../../shared/api/routines.mock';
import { sessionStore } from '../../../shared/auth/sessionStore';
import type { AuthenticatedUser } from '../../../shared/types/roles';
import { exerciseApiMock, resetExerciseApiMock } from './exerciseApi.mock';
import type { ExerciseCreateInput } from './types';

const trainer: AuthenticatedUser = {
  id: 'user-trainer@forjafit.demo',
  email: 'trainer@forjafit.demo',
  role: 'trainer',
  capabilities: { can_generate: true, can_validate: false },
};

const input: ExerciseCreateInput = {
  name: 'Sentadilla',
  muscleGroupId: '3',
  exerciseType: 'fuerza',
  intensity: 'alto',
};

/** Runs `action` and returns the `ApiError` it threw. */
async function apiErrorOf(action: () => Promise<unknown>): Promise<ApiError> {
  try {
    await action();
  } catch (error) {
    if (error instanceof ApiError) return error;
  }
  throw new Error('Expected an ApiError.');
}

beforeEach(() => {
  resetExerciseApiMock();
  sessionStore.save('token', trainer);
});

afterEach(() => {
  sessionStore.clear();
});

describe('exerciseApiMock.create', () => {
  it('registers the exercise for the signed-in trainer with today as date', async () => {
    const created = await exerciseApiMock.create({ ...input, name: '  Sentadilla  ' });

    expect(created).toMatchObject({
      name: 'Sentadilla',
      muscleGroupName: 'Piernas',
      trainerId: trainer.id,
      registrationDate: new Date().toISOString().slice(0, 10),
    });
    expect(created).not.toHaveProperty('description');
    expect(await exerciseApiMock.list()).toContainEqual(created);
  });

  it('rejects anyone who is not a trainer', async () => {
    sessionStore.save('token', { ...trainer, role: 'administrator' });

    const error = await apiErrorOf(() => exerciseApiMock.create(input));

    expect(error).toMatchObject({ status: 403, code: 'PERMISSION_DENIED' });
  });

  it('rejects a duplicate name in the same group and names the existing exercise', async () => {
    const error = await apiErrorOf(() =>
      exerciseApiMock.create({ ...input, name: 'press  DE banca con BARRA', muscleGroupId: '1' }),
    );

    expect(error).toMatchObject({ status: 409, code: 'EXERCISE_DUPLICATE' });
    expect(error.details).toMatchObject({ existing: { name: 'Press de banca con barra' } });
  });

  it('accepts the same name in another muscle group', async () => {
    await expect(
      exerciseApiMock.create({ ...input, name: 'Press de banca con barra', muscleGroupId: '2' }),
    ).resolves.toMatchObject({ muscleGroupName: 'Espalda' });
  });

  it('rejects an unknown muscle group and an empty name', async () => {
    const unknownGroup = await apiErrorOf(() =>
      exerciseApiMock.create({ ...input, muscleGroupId: '99' }),
    );
    const emptyName = await apiErrorOf(() => exerciseApiMock.create({ ...input, name: '   ' }));

    expect(unknownGroup).toMatchObject({ status: 404, code: 'MUSCLE_GROUP_NOT_FOUND' });
    expect(emptyName).toMatchObject({ status: 422, code: 'INVALID_INPUT' });
  });

  it('forgets created exercises on reset', async () => {
    await exerciseApiMock.create(input);

    resetExerciseApiMock();

    expect(await exerciseApiMock.list()).toHaveLength(DEMO_EXERCISES.length);
  });
});

describe('exerciseApiMock: demo catalog', () => {
  // Generated routines pick from DEMO_EXERCISES, the seed itself; the
  // hand-written demo routines must reference ids from it too.
  it('knows every exercise of the demo routines, so they show a name', async () => {
    const routines = await Promise.all([
      routineApiMock.getRoutine(1001),
      routineApiMock.getRoutine(1004),
      routineApiMock.getRoutine(1005),
      routineApiMock.getActiveRoutineForClient('user-client@forjafit.demo'),
    ]);

    const known = new Set((await exerciseApiMock.list()).map((exercise) => exercise.id));
    const used = routines.flatMap((routine) =>
      routine.composition.map((entry) => String(entry.idExercise)),
    );
    expect(used.filter((id) => !known.has(id))).toEqual([]);
  });
});
