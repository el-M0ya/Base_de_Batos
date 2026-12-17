import { afterEach, describe, expect, it, vi } from 'vitest';
import { httpClient } from '../../../shared/api/httpClient';
import { routineAssignmentApi } from './routineAssignmentApi';

/** The proposed `GET /clients` (#204): active clients only. */
const rawClients = [
  { id_user: 5, name: 'Rodrigo Ramos', email: 'rodrigo@x.demo' },
  { id_user: 6, name: 'Elena Valdés', email: 'elena@x.demo' },
];

/** The proposed `GET /users/names` (#223). */
const rawNames = [{ id_user: 2, name: 'Marcos García', role: 'TRAINER' }];

/** `/training-programs` as the backend sends it. */
const rawPrograms = [
  { id_workout_program: 10, name: 'Movilidad' },
  { id_workout_program: 11, name: 'Fuerza' },
];

/** One routine of the proposed `GET /routines`. */
function rawRoutine(id: number, creationDate: string) {
  return {
    id_routine: id,
    id_workout_program: 11,
    id_trainer_creator: 2,
    creation_date: creationDate,
    status: 'APPROVED',
    parameters: {
      total_exercises: 8,
      intensity_level: 'MEDIUM',
      cardio_ratio: '30.00',
      strength_ratio: '50.00',
      flexibility_ratio: '20.00',
      covered_muscle_group_ids: [1, 2],
    },
  };
}

/**
 * Answers GET requests by path, as the backend would.
 *
 * @param extra - Responses for the paths under test.
 */
function stubGet(extra: Record<string, unknown>) {
  const responses: Record<string, unknown> = {
    '/clients': rawClients,
    '/users/names': rawNames,
    '/training-programs': rawPrograms,
    '/training-programs/authorized': [rawPrograms[1]],
    ...extra,
  };
  return vi.spyOn(httpClient, 'get').mockImplementation((path: string) => {
    if (!(path in responses)) throw new Error(`Unexpected GET ${path}`);
    return Promise.resolve(responses[path]);
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('routineAssignmentApi: queries', () => {
  it('offers the clients and, to administrators, every program, sorted by name', async () => {
    stubGet({});

    const options = await routineAssignmentApi.getOptions('administrator');

    expect(options.clients).toEqual([
      { id: '6', name: 'Elena Valdés', email: 'elena@x.demo' },
      { id: '5', name: 'Rodrigo Ramos', email: 'rodrigo@x.demo' },
    ]);
    expect(options.programs).toEqual([
      { id: '11', name: 'Fuerza' },
      { id: '10', name: 'Movilidad' },
    ]);
  });

  it('offers trainers only their authorized programs', async () => {
    stubGet({});

    const options = await routineAssignmentApi.getOptions('trainer');

    expect(options.programs).toEqual([{ id: '11', name: 'Fuerza' }]);
  });

  it('maps the proposed routine summaries with names, percentages and newest first', async () => {
    stubGet({
      '/routines': [
        rawRoutine(1001, '2026-11-25'),
        { ...rawRoutine(1007, '2026-11-29'), name: 'Fuerza tren superior · fase 2' },
      ],
    });

    const routines = await routineAssignmentApi.listRoutines('administrator');

    expect(routines.map((routine) => routine.id)).toEqual(['1007', '1001']);
    expect(routines[0]?.name).toBe('Fuerza tren superior · fase 2');
    // 1001 comes without a name, as the backend sends it until issue #241.
    expect(routines[1]).toEqual({
      id: '1001',
      name: 'Rutina #1001',
      programId: '11',
      programName: 'Fuerza',
      creatorName: 'Marcos García',
      creationDate: '2026-11-25',
      status: 'APPROVED',
      totalExercises: 8,
      intensity: 'MEDIUM',
      distribution: { strength: 50, cardio: 30, flexibility: 20 },
    });
  });

  it('sends creator=me when the role is trainer', async () => {
    const get = vi
      .spyOn(httpClient, 'get')
      .mockResolvedValue([rawRoutine(1001, '2026-11-25')]);
    await routineAssignmentApi.listRoutines('trainer');
    expect(get).toHaveBeenCalledWith('/routines', {
      params: { creator: 'me' },
    });
  });

  it('sends no params when the role is administrator', async () => {
    const get = vi
      .spyOn(httpClient, 'get')
      .mockResolvedValue([rawRoutine(1001, '2026-11-25')]);
    await routineAssignmentApi.listRoutines('administrator');
    expect(get).toHaveBeenCalledWith('/routines', { params: {} });
  });

  it("names the client's enrolled programs and sorts them", async () => {
    const get = stubGet({
      '/enrolments/client/5': [
        { id_client: 5, id_workout_program: 10, enrollment_date: '2026-09-01' },
        { id_client: 5, id_workout_program: 11, enrollment_date: '2026-10-01' },
      ],
    });

    const programs = await routineAssignmentApi.listClientPrograms('trainer', '5');

    expect(get).toHaveBeenCalledWith('/enrolments/client/5');
    expect(programs).toEqual([
      { id: '11', name: 'Fuerza' },
      { id: '10', name: 'Movilidad' },
    ]);
  });

  it("maps the client's active assignments in the backend's order", async () => {
    stubGet({
      '/assignments/client/5': [
        {
          id_assignment: 4,
          id_routine: 1007,
          id_client: 5,
          assignment_date: '2026-12-01',
          end_date: null,
        },
        {
          id_assignment: 2,
          id_routine: 1001,
          id_client: 5,
          assignment_date: '2026-11-25',
          end_date: '2027-01-31',
        },
      ],
    });

    const assignments = await routineAssignmentApi.listClientAssignments('trainer', '5');

    expect(assignments).toEqual([
      { id: '4', routineId: '1007', startDate: '2026-12-01', endDate: null },
      { id: '2', routineId: '1001', startDate: '2026-11-25', endDate: '2027-01-31' },
    ]);
  });
});

describe('routineAssignmentApi: creator names', () => {
  it('still lists the routines when the names lookup fails', async () => {
    const get = stubGet({ '/routines': [rawRoutine(1001, '2026-11-25')] });
    get.mockImplementation((path: string) =>
      path === '/users/names'
        ? Promise.reject(new Error('not there yet'))
        : Promise.resolve(path === '/routines' ? [rawRoutine(1001, '2026-11-25')] : rawPrograms),
    );

    const routines = await routineAssignmentApi.listRoutines('trainer');

    expect(routines[0]?.creatorName).toBe('#2');
  });
});

describe('routineAssignmentApi: mutations', () => {
  it('posts the assignment with numeric ids and both dates', async () => {
    const post = vi.spyOn(httpClient, 'post').mockResolvedValue({});

    await routineAssignmentApi.createAssignment({
      clientId: '5',
      routineId: '1001',
      startDate: '2026-12-07',
      endDate: null,
    });

    expect(post).toHaveBeenCalledWith('/assignments', {
      id_routine: 1001,
      id_client: 5,
      assignment_date: '2026-12-07',
      end_date: null,
    });
  });
});
