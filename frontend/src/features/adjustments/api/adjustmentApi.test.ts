import { describe, expect, it, vi } from 'vitest';
import { httpClient } from '../../../shared/api/httpClient';
import { adjustmentApi } from './adjustmentApi';

/** A `request` row as the backend sends it. */
const rawRequest = {
  id_request: 7,
  id_client: 3,
  client_name: 'Carlos Mendieta',
  id_routine: 9,
  routine_name: 'Resistencia general',
  id_trainer: 2,
  trainer_name: 'Marcos García',
  reason: 'Falta de tiempo',
  request_date: '2026-11-25',
  status: 'PENDING',
};

describe('adjustmentApi', () => {
  it('maps backend requests to the frontend model and omits a missing result', async () => {
    const get = vi.spyOn(httpClient, 'get').mockResolvedValue([{ ...rawRequest, result: null }]);

    const [request] = await adjustmentApi.listForTrainer('2');

    expect(get).toHaveBeenCalledWith('/adjustment-requests/trainer/2');
    expect(request).toEqual({
      id: '7',
      clientId: '3',
      clientName: 'Carlos Mendieta',
      routineId: '9',
      routineName: 'Resistencia general',
      trainerId: '2',
      trainerName: 'Marcos García',
      reason: 'Falta de tiempo',
      requestDate: '2026-11-25',
      status: 'PENDING',
    });
    expect(request).not.toHaveProperty('result');
  });

  it('maps the optional program of a request', async () => {
    vi.spyOn(httpClient, 'get').mockResolvedValue([
      { ...rawRequest, id_workout_program: 4, program_name: 'Acondicionamiento general' },
      { ...rawRequest, id_request: 8, id_workout_program: null, program_name: null },
    ]);

    const [withProgram, withoutProgram] = await adjustmentApi.listForTrainer('2');

    expect(withProgram).toMatchObject({ programId: 4, programName: 'Acondicionamiento general' });
    expect(withoutProgram).not.toHaveProperty('programId');
    expect(withoutProgram).not.toHaveProperty('programName');
  });

  it('maps the result of a resolved request', async () => {
    vi.spyOn(httpClient, 'get').mockResolvedValue([
      {
        ...rawRequest,
        status: 'RESOLVED',
        result: {
          adjustment_description: 'Circuito más corto',
          response_date: '2026-11-26',
          id_trainer_resolver: 2,
          trainer_resolver_name: 'Marcos García',
          id_routine_resulting: 12,
          routine_resulting_name: 'Resistencia general (ajustada)',
        },
      },
    ]);

    const [request] = await adjustmentApi.listForClient('3');

    expect(request?.result).toEqual({
      description: 'Circuito más corto',
      responseDate: '2026-11-26',
      resolverTrainerId: '2',
      resolverTrainerName: 'Marcos García',
      resultingRoutineId: '12',
      resultingRoutineName: 'Resistencia general (ajustada)',
    });
  });

  it('encodes ids in the URL and maps the form options', async () => {
    const get = vi.spyOn(httpClient, 'get').mockResolvedValue({
      routines: [{ id: 9, name: 'Resistencia general' }],
      trainers: [{ id: 2, name: 'Marcos García' }],
    });

    const options = await adjustmentApi.getRequestOptions('user@demo');

    expect(get).toHaveBeenCalledWith('/adjustment-requests/client/user%40demo/options');
    expect(options).toEqual({
      routines: [{ id: '9', name: 'Resistencia general' }],
      trainers: [{ id: '2', name: 'Marcos García' }],
    });
  });

  it('returns the original composition sorted by execution order', async () => {
    const get = vi.spyOn(httpClient, 'get').mockResolvedValue([
      {
        id_exercise: 5,
        exercise_name: 'Remo',
        execution_order: 2,
        sets: 3,
        repetitions: 12,
        rest_seconds: 60,
      },
      {
        id_exercise: 4,
        exercise_name: 'Burpees',
        execution_order: 1,
        sets: 4,
        repetitions: 10,
        rest_seconds: 45,
      },
    ]);

    const composition = await adjustmentApi.getOriginalComposition('7');

    expect(get).toHaveBeenCalledWith('/adjustment-requests/7/original-composition');
    expect(composition).toEqual([
      { exerciseId: '4', exerciseName: 'Burpees', sets: 4, repetitions: 10, restSeconds: 45 },
      { exerciseId: '5', exerciseName: 'Remo', sets: 3, repetitions: 12, restSeconds: 60 },
    ]);
  });

  it('sends the backend field names when creating a request', async () => {
    const post = vi.spyOn(httpClient, 'post').mockResolvedValue(rawRequest);

    await adjustmentApi.create('3', { routineId: '9', trainerId: '2', reason: 'Falta de tiempo' });

    expect(post).toHaveBeenCalledWith('/adjustment-requests', {
      id_client: '3',
      id_routine: '9',
      id_trainer: '2',
      reason: 'Falta de tiempo',
    });
  });

  it('sends the adjusted composition with its execution order when resolving', async () => {
    const post = vi.spyOn(httpClient, 'post').mockResolvedValue(rawRequest);

    await adjustmentApi.resolve('7', '2', {
      description: 'Circuito más corto',
      composition: [
        { exerciseId: '5', exerciseName: 'Remo', sets: 3, repetitions: 12, restSeconds: 60 },
        { exerciseId: '4', exerciseName: 'Burpees', sets: 2, repetitions: 10, restSeconds: 0 },
      ],
    });

    expect(post).toHaveBeenCalledWith('/adjustment-requests/7/result', {
      id_trainer_resolver: '2',
      adjustment_description: 'Circuito más corto',
      composition: [
        { id_exercise: '5', execution_order: 1, sets: 3, repetitions: 12, rest_seconds: 60 },
        { id_exercise: '4', execution_order: 2, sets: 2, repetitions: 10, rest_seconds: 0 },
      ],
    });
  });
});
