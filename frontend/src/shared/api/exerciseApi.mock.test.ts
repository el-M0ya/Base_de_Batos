import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ApiError } from './apiError';
import { DEMO_EXERCISES } from './routineCatalog.mock';
import { routineApiMock } from './routines.mock';
import { sessionStore } from '../auth/sessionStore';
import type { AuthenticatedUser } from '../types/roles';
import { exerciseApiMock, resetExerciseApiMock } from './exerciseApi.mock';
import type { ExerciseCreateInput } from '../types/exercise';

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

describe('exerciseApiMock.remove', () => {
  const admin: AuthenticatedUser = {
    ...trainer,
    id: 'user-admin@forjafit.demo',
    role: 'administrator',
  };

  it('deletes an exercise no routine uses', async () => {
    const created = await exerciseApiMock.create(input);
    sessionStore.save('token', admin);

    await exerciseApiMock.remove(created.id);

    const ids = (await exerciseApiMock.list()).map((exercise) => exercise.id);
    expect(ids).not.toContain(created.id);
  });

  it('refuses a demo exercise, which the demo routines use', async () => {
    sessionStore.save('token', admin);
    const id = String(DEMO_EXERCISES[0]?.id);

    const error = await apiErrorOf(() => exerciseApiMock.remove(id));

    expect(error).toMatchObject({ status: 409, code: 'BUSINESS_RULE_VIOLATION' });
  });

  it('refuses anyone who is not an administrator and unknown exercises', async () => {
    expect(await apiErrorOf(() => exerciseApiMock.remove('1'))).toMatchObject({ status: 403 });

    sessionStore.save('token', admin);
    expect(await apiErrorOf(() => exerciseApiMock.remove('99999'))).toMatchObject({
      status: 404,
      code: 'EXERCISE_NOT_FOUND',
    });
  });
});
