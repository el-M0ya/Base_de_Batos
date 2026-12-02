import { beforeEach, describe, expect, it } from 'vitest';
import { adjustmentApiMock as api, resetAdjustmentApiMock } from './adjustmentApi.mock';
import type { CompositionEntry } from './types';

const CLIENT = 'user-client@forjafit.demo';
const TRAINER = 'user-trainer@forjafit.demo';
const CHIEF = 'user-chief@forjafit.demo';

/** Returns the composition entry at `index`, failing the test if it is missing. */
function at(composition: readonly CompositionEntry[], index: number): CompositionEntry {
  const item = composition[index];
  if (item === undefined) throw new Error(`No composition entry at ${index}`);
  return item;
}

beforeEach(() => {
  resetAdjustmentApiMock();
});

describe('adjustmentApiMock: queries', () => {
  it('lists only the client requests, newest first', async () => {
    const requests = await api.listForClient(CLIENT);

    expect(requests.map((request) => request.id)).toEqual([
      'adjustment-1',
      'adjustment-2',
      'adjustment-3',
    ]);
  });

  it('lists only the requests addressed to the trainer (RF-34)', async () => {
    const marcos = await api.listForTrainer(TRAINER);
    const ana = await api.listForTrainer(CHIEF);

    expect(marcos.every((request) => request.trainerId === TRAINER)).toBe(true);
    expect(marcos.map((request) => request.clientName)).toContain('Carlos Mendieta');
    expect(ana.map((request) => request.id)).toEqual(['adjustment-5', 'adjustment-3']);
  });

  it('offers only the routines with an open assignment, plus the trainers', async () => {
    const options = await api.getRequestOptions(CLIENT);

    // routine-2 and routine-3 were replaced by their adjusted versions.
    expect(options.routines.map((routine) => routine.id)).toEqual([
      'routine-1',
      'routine-4',
      'routine-5',
    ]);
    expect(options.trainers.map((trainer) => trainer.id)).toEqual([TRAINER, CHIEF]);
  });

  it('returns the original composition in execution order', async () => {
    const composition = await api.getOriginalComposition('adjustment-1');

    expect(composition.map((item) => item.exerciseName)).toEqual([
      'Press de banca',
      'Fondos en paralelas',
      'Press inclinado con mancuernas',
      'Remo con barra',
    ]);
  });

  it('returns copies, so callers cannot change the stored data', async () => {
    const [first] = await api.listForClient(CLIENT);
    if (first !== undefined) first.reason = 'changed';

    const [again] = await api.listForClient(CLIENT);
    expect(again?.reason).not.toBe('changed');
  });
});

describe('adjustmentApiMock: create', () => {
  it('creates a pending request with the trimmed reason and display names', async () => {
    const created = await api.create(CLIENT, {
      routineId: 'routine-4',
      trainerId: CHIEF,
      reason: '  Me duele la rodilla  ',
    });

    expect(created).toMatchObject({
      clientName: 'Rodrigo Ramos',
      routineName: 'Fuerza máxima · fase 2 (ajustada)',
      trainerName: 'Ana Lorente',
      reason: 'Me duele la rodilla',
      status: 'PENDING',
    });
    expect(created).not.toHaveProperty('result');
    expect(await api.listForClient(CLIENT)).toHaveLength(4);
  });

  it('rejects a second open request for the same routine (R12)', async () => {
    await expect(
      api.create(CLIENT, { routineId: 'routine-1', trainerId: TRAINER, reason: 'Otra vez' }),
    ).rejects.toMatchObject({ status: 409, code: 'PENDING_REQUEST_EXISTS' });
  });

  it('treats an in-progress request as open too (R12)', async () => {
    await expect(
      api.create('client-3', { routineId: 'routine-7', trainerId: CHIEF, reason: 'Otra vez' }),
    ).rejects.toMatchObject({ status: 409, code: 'PENDING_REQUEST_EXISTS' });
  });

  it('rejects routines that are not currently assigned to the client', async () => {
    // routine-2 is closed; routine-6 belongs to another client.
    for (const routineId of ['routine-2', 'routine-6']) {
      await expect(
        api.create(CLIENT, { routineId, trainerId: TRAINER, reason: 'Motivo' }),
      ).rejects.toMatchObject({ status: 422, code: 'ROUTINE_NOT_ASSIGNED' });
    }
  });

  it('rejects an unknown trainer and an empty reason', async () => {
    await expect(
      api.create(CLIENT, { routineId: 'routine-4', trainerId: 'nobody', reason: 'Motivo' }),
    ).rejects.toMatchObject({ code: 'TRAINER_NOT_FOUND' });
    await expect(
      api.create(CLIENT, { routineId: 'routine-4', trainerId: TRAINER, reason: '   ' }),
    ).rejects.toMatchObject({ code: 'INVALID_INPUT' });
  });
});

describe('adjustmentApiMock: resolve', () => {
  it('lets only the selected trainer resolve the request (RF-34)', async () => {
    const composition = await api.getOriginalComposition('adjustment-1');

    await expect(
      api.resolve('adjustment-1', CHIEF, { description: 'Ajuste', composition }),
    ).rejects.toMatchObject({ status: 403, code: 'TRAINER_MISMATCH' });
  });

  it('rejects unknown and already resolved requests', async () => {
    await expect(
      api.resolve('missing', TRAINER, { description: 'Ajuste', composition: [] }),
    ).rejects.toMatchObject({ status: 404, code: 'REQUEST_NOT_FOUND' });
    await expect(
      api.resolve('adjustment-2', TRAINER, { description: 'Ajuste', composition: [] }),
    ).rejects.toMatchObject({ status: 409, code: 'REQUEST_NOT_OPEN' });
  });

  it('rejects compositions that break the adjustment rules', async () => {
    const original = await api.getOriginalComposition('adjustment-1');
    const bench = at(original, 0);
    const invalid: CompositionEntry[][] = [
      [],
      [{ ...bench, exerciseId: 'exercise-99' }],
      [bench, bench],
      [{ ...bench, sets: 0 }],
      [{ ...bench, repetitions: 2.5 }],
      [{ ...bench, restSeconds: -1 }],
    ];

    for (const composition of invalid) {
      await expect(
        api.resolve('adjustment-1', TRAINER, { description: 'Ajuste', composition }),
      ).rejects.toMatchObject({ status: 422, code: 'INVALID_COMPOSITION' });
    }
  });

  it('creates the adjusted routine, reassigns it and records the result', async () => {
    const original = await api.getOriginalComposition('adjustment-1');
    const adjusted = [at(original, 3), { ...at(original, 0), sets: 3, restSeconds: 0 }];

    const resolved = await api.resolve('adjustment-1', TRAINER, {
      description: '  Sin fondos ni press inclinado  ',
      composition: adjusted,
    });

    expect(resolved.status).toBe('RESOLVED');
    expect(resolved.result).toMatchObject({
      description: 'Sin fondos ni press inclinado',
      resolverTrainerName: 'Marcos García',
      resultingRoutineName: 'Hipertrofia tren superior (ajustada)',
    });

    const newRoutineId = resolved.result?.resultingRoutineId ?? '';
    const options = await api.getRequestOptions(CLIENT);
    expect(options.routines.map((routine) => routine.id)).toContain(newRoutineId);
    expect(options.routines.map((routine) => routine.id)).not.toContain('routine-1');

    // The original routine keeps its composition; the new one has the adjusted one.
    expect(await api.getOriginalComposition('adjustment-1')).toHaveLength(4);
    await expect(
      api.resolve('adjustment-1', TRAINER, { description: 'Otra', composition: adjusted }),
    ).rejects.toMatchObject({ code: 'REQUEST_NOT_OPEN' });
  });
});
