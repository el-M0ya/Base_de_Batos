import { beforeEach, describe, expect, it } from 'vitest';
import type { GenerateRoutineInput } from '../types/routine';
import { ApiError } from './apiError';
import { resetRoutineApiMock, routineApiMock } from './routines.mock';

/** Valid request for the demo program "Fuerza" (id 1). */
const validInput: GenerateRoutineInput = {
  name: 'Fuerza tren superior',
  programId: 1,
  totalExercises: 8,
  targetIntensity: 'medio',
  proportions: { fuerza: 50, cardio: 30, flexibilidad: 20 },
};

/** Runs a generation that must fail and returns its `ApiError`. */
async function generationError(input: GenerateRoutineInput): Promise<ApiError> {
  const error: unknown = await routineApiMock.generateRoutine(input).catch((caught) => caught);
  if (!(error instanceof ApiError)) throw new Error('Expected an ApiError');
  return error;
}

describe('routine API mock: generation', () => {
  beforeEach(() => {
    resetRoutineApiMock();
  });

  describe('routine API mock: active client routine', () => {
    const demoClientId = 'user-client@forjafit.demo';

    it('returns a complete active routine only for its assigned demo client', async () => {
      const routine = await routineApiMock.getActiveRoutineForClient(demoClientId);

      expect(routine.id).toBe(1001);
      expect(routine.parameters.totalExercises).toBeGreaterThan(0);
      expect(routine.composition.length).toBeGreaterThan(0);
      expect(routine.structure.blocks.length).toBeGreaterThan(0);
      await expect(
        routineApiMock.getActiveRoutineForClient('user-trainer@forjafit.demo'),
      ).rejects.toMatchObject({
        status: 404,
        code: 'RESOURCE_NOT_FOUND',
      });
    });
  });

  it('keeps the trimmed name and rejects a blank or too long one (issue #241)', async () => {
    const routine = await routineApiMock.generateRoutine({ ...validInput, name: '  Fuerza A ' });

    expect(routine.name).toBe('Fuerza A');
    for (const name of ['   ', 'x'.repeat(101)]) {
      const error = await generationError({ ...validInput, name });
      expect(error).toMatchObject({ status: 422, code: 'INVALID_INPUT' });
    }
  });

  it('lets a successor keep the replaced routine name unless a new one is given', async () => {
    const kept = await routineApiMock.replaceRoutine(1001, {
      strategyName: 'balanced',
      totalExercises: 8,
      targetIntensity: 'medio',
      exerciseTypeProportions: { fuerza: 50, cardio: 30, flexibilidad: 20 },
    });
    const renamed = await routineApiMock.replaceRoutine(1001, {
      name: 'Fuerza tren superior · fase 2',
      strategyName: 'balanced',
      totalExercises: 8,
      targetIntensity: 'medio',
      exerciseTypeProportions: { fuerza: 50, cardio: 30, flexibilidad: 20 },
    });

    expect(kept.successorName).toBe('Fuerza tren superior');
    expect(renamed.successorName).toBe('Fuerza tren superior · fase 2');
  });

  it('reports which programs allow generation', async () => {
    const programs = await routineApiMock.listAuthorizedPrograms();

    expect(programs.map(({ name, canGenerate }) => [name, canGenerate])).toEqual([
      ['Fuerza', true],
      ['Movilidad', false],
      ['Acondicionamiento general', true],
    ]);
  });

  it('splits the exercises by type like the balanced strategy and starts as a draft', async () => {
    const routine = await routineApiMock.generateRoutine(validInput);

    // 8 × 50/30/20 % = 4 / 2.4 / 1.6 → the leftover slot goes to flexibility (0.6 > 0.4).
    expect(routine.composition.map((entry) => entry.idExercise)).toEqual([
      102, 103, 106, 101, 107, 108, 110, 111,
    ]);
    expect(routine.status).toBe('DRAFT');
    expect(routine.parameters).toMatchObject({
      totalExercises: 8,
      intensityLevel: 'MEDIUM',
      strengthRatio: 50,
      cardioRatio: 30,
      flexibilityRatio: 20,
      coveredMuscleGroupIds: [1, 2, 3],
    });
    expect(routine.composition[0]).toEqual({
      idExercise: 102,
      executionOrder: 1,
      sets: 3,
      repetitions: 10,
      restSeconds: 60,
    });
  });

  it('keeps generated routines so the detail screen can open them', async () => {
    const first = await routineApiMock.generateRoutine(validInput);
    const second = await routineApiMock.generateRoutine(validInput);

    expect(second.id).toBe(first.id + 1);
    await expect(routineApiMock.getRoutine(first.id)).resolves.toEqual(first);
  });

  it('names the exercise type it cannot fill (CA-06)', async () => {
    const error = await generationError({
      ...validInput,
      proportions: { fuerza: 30, cardio: 30, flexibilidad: 40 },
    });

    expect(error.status).toBe(422);
    expect(error.code).toBe('INVALID_INPUT');
    expect(error.message).toMatch(/^Not enough flexibilidad exercises/);
  });

  it.each([
    [
      'proportions that do not add up to 100',
      { proportions: { fuerza: 50, cardio: 30, flexibilidad: 10 } },
      422,
      'INVALID_INPUT',
    ],
    ['zero exercises', { totalExercises: 0 }, 422, 'INVALID_INPUT'],
    ['an unknown program', { programId: 99 }, 404, 'RESOURCE_NOT_FOUND'],
    ['a validate-only program', { programId: 2 }, 403, 'PERMISSION_DENIED'],
    ['a program without muscle groups', { programId: 3 }, 409, 'BUSINESS_RULE_VIOLATION'],
  ] as const)('rejects %s', async (_case, override, status, code) => {
    const error = await generationError({ ...validInput, ...override });

    expect(error.status).toBe(status);
    expect(error.code).toBe(code);
  });
});

describe('routine API mock: demo routines', () => {
  beforeEach(() => {
    resetRoutineApiMock();
  });

  it('opens every listed routine with an empty history when nobody reviewed it', async () => {
    const mine = await routineApiMock.listByCreator();

    expect(mine.map((routine) => routine.id)).toEqual([1001, 1004, 1005, 1006, 1007]);
    await expect(routineApiMock.getRoutine(1005)).resolves.toMatchObject({
      id: 1005,
      status: 'APPROVED',
    });
    await expect(routineApiMock.listValidations(1005)).resolves.toEqual([]);
  });

  it('gives generated routines an empty history and unknown ids a 404', async () => {
    const generated = await routineApiMock.generateRoutine(validInput);

    await expect(routineApiMock.listValidations(generated.id)).resolves.toEqual([]);
    await expect(routineApiMock.listValidations(9999)).rejects.toMatchObject({ status: 404 });
  });

  it('lists the pending routines and lets the reviewer decide on any of them', async () => {
    const pending = await routineApiMock.listPending();

    expect(pending.map((routine) => routine.id)).toEqual([1001, 1002, 1003]);
    await expect(
      routineApiMock.reviewRoutine(1002, { decision: 'APPROVED' }),
    ).resolves.toMatchObject({ idRoutine: 1002, routineStatus: 'APPROVED' });
    await expect(
      routineApiMock.reviewRoutine(1005, { decision: 'APPROVED' }),
    ).rejects.toMatchObject({ status: 422, code: 'INVALID_INPUT' });
  });
});

describe('routineApiMock.submitForReview', () => {
  beforeEach(() => {
    resetRoutineApiMock();
  });

  it('sends a generated draft to review, so it shows as pending', async () => {
    const generated = await routineApiMock.generateRoutine(validInput);

    const output = await routineApiMock.submitForReview(generated.id);

    expect(output).toEqual({ idRoutine: generated.id, status: 'PENDING_REVIEW' });
    expect((await routineApiMock.getRoutine(generated.id)).status).toBe('PENDING_REVIEW');
  });

  it('moves a demo draft into the pending list', async () => {
    const draft = (await routineApiMock.listByCreator()).find((r) => r.status === 'DRAFT');
    if (draft === undefined) throw new Error('The demo needs a draft routine.');

    await routineApiMock.submitForReview(draft.id);

    const pending = await routineApiMock.listPending();
    expect(pending.map((routine) => routine.id)).toContain(draft.id);
  });

  it('refuses routines that are not drafts and unknown ones', async () => {
    await expect(routineApiMock.submitForReview(1001)).rejects.toMatchObject({ status: 422 });
    await expect(routineApiMock.submitForReview(9999)).rejects.toMatchObject({ status: 404 });
  });
});

describe('routineApiMock.resubmitRoutine', () => {
  beforeEach(() => {
    resetRoutineApiMock();
  });

  it('sends a rejected demo routine back to the pending list', async () => {
    const rejected = (await routineApiMock.listByCreator()).find((r) => r.status === 'REJECTED');
    if (rejected === undefined) throw new Error('The demo needs a rejected routine.');

    const output = await routineApiMock.resubmitRoutine(rejected.id, { id: rejected.id });

    expect(output).toEqual({ idRoutine: rejected.id, status: 'PENDING_REVIEW' });
    const pending = await routineApiMock.listPending();
    expect(pending.map((routine) => routine.id)).toContain(rejected.id);
  });

  it('refuses routines that are not rejected and unknown ones', async () => {
    await expect(routineApiMock.resubmitRoutine(1001, { id: 1001 })).rejects.toMatchObject({
      status: 422,
    });
    await expect(routineApiMock.resubmitRoutine(9999, { id: 9999 })).rejects.toMatchObject({
      status: 404,
    });
  });
});
