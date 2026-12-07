import { beforeEach, describe, expect, it } from 'vitest';
import { ApiError } from '../../../shared/api/apiError';
import {
  resetRoutineAssignmentApiMock,
  routineAssignmentApiMock as api,
} from './routineAssignmentApi.mock';
import type { AssignmentInput } from './types';

const RODRIGO = 'user-client@forjafit.demo';
const ELENA = 'client-3';

/** A valid new assignment: routine 1007 is in program-1, where Rodrigo is enrolled. */
const newAssignment: AssignmentInput = {
  clientId: RODRIGO,
  routineId: '1007',
  startDate: '2026-12-01',
  endDate: null,
};

/** Runs a create and returns the `ApiError` it rejects with. */
async function createError(input: AssignmentInput): Promise<ApiError> {
  const error: unknown = await api.createAssignment(input).catch((caught: unknown) => caught);
  if (!(error instanceof ApiError)) throw new Error('Expected an ApiError');
  return error;
}

beforeEach(() => {
  resetRoutineAssignmentApiMock();
});

describe('routineAssignmentApiMock: queries', () => {
  it('offers only active clients, sorted by name', async () => {
    const options = await api.getOptions();

    expect(options.clients.map((client) => client.name)).toEqual([
      'Carlos Mendieta',
      'Elena Valdés',
      'Rodrigo Ramos',
    ]);
    expect(options.programs).toHaveLength(4);
  });

  it('lists every routine with names, newest first', async () => {
    const routines = await api.listRoutines();

    expect(routines[0]).toMatchObject({
      id: '1012',
      programName: 'Resistencia cardiovascular',
      creatorName: 'Ana Lorente',
    });
    expect(new Set(routines.map((routine) => routine.status))).toEqual(
      new Set(['APPROVED', 'PENDING_REVIEW', 'REJECTED', 'REPLACED']),
    );
  });

  it("lists the client's enrolled programs, sorted by name", async () => {
    expect((await api.listClientPrograms(RODRIGO)).map((program) => program.name)).toEqual([
      'Fuerza de tren superior',
      'Movilidad y recuperación',
    ]);
    expect(await api.listClientPrograms(ELENA)).toEqual([]);
  });

  it('lists only active assignments, newest first', async () => {
    const assignments = await api.listClientAssignments(RODRIGO);

    // Routine 998's assignment ended on 2026-11-30, so it is not listed.
    expect(assignments.map((assignment) => assignment.routineId)).toEqual(['1004', '1001']);
  });

  it('rejects an unknown client with 404 and the resource in the details', async () => {
    await expect(api.listClientAssignments('nobody')).rejects.toMatchObject({
      status: 404,
      code: 'RESOURCE_NOT_FOUND',
      details: { resource: 'client' },
    });
  });
});

describe('routineAssignmentApiMock: createAssignment', () => {
  it('saves a valid assignment, which then appears as active', async () => {
    await api.createAssignment(newAssignment);

    const assignments = await api.listClientAssignments(RODRIGO);
    expect(assignments[0]).toMatchObject({ routineId: '1007', startDate: '2026-12-01' });
  });

  it('accepts a routine of any status', async () => {
    await expect(
      api.createAssignment({ ...newAssignment, routineId: '1010' }),
    ).resolves.toBeUndefined();
  });

  it('saves a future assignment without listing it until it starts', async () => {
    await api.createAssignment({ ...newAssignment, startDate: '2099-01-01' });

    const assignments = await api.listClientAssignments(RODRIGO);
    expect(assignments.map((assignment) => assignment.routineId)).not.toContain('1007');
  });

  it.each([
    ['an impossible date', { startDate: '2026-02-30' }, 422, 'VALIDATION_ERROR'],
    ['an end before the start', { endDate: '2026-11-30' }, 422, 'INVALID_INPUT'],
    ['an unknown routine', { routineId: '9999' }, 404, 'RESOURCE_NOT_FOUND'],
    [
      'a program the client is not enrolled in',
      { routineId: '1009' },
      409,
      'BUSINESS_RULE_VIOLATION',
    ],
    ['an active duplicate', { routineId: '1001' }, 409, 'DUPLICATE_RESOURCE'],
    ['an ended duplicate', { routineId: '998' }, 409, 'DUPLICATE_RESOURCE'],
  ] as const)('rejects %s', async (_case, change, status, code) => {
    const error = await createError({ ...newAssignment, ...change });

    expect(error.status).toBe(status);
    expect(error.code).toBe(code);
  });

  it('checks the routine before the client, like the backend', async () => {
    const error = await createError({ ...newAssignment, clientId: 'nobody', routineId: '9999' });

    expect(error.details).toMatchObject({ resource: 'routine' });
  });

  it('names the client when only the client is unknown', async () => {
    const error = await createError({ ...newAssignment, clientId: 'nobody' });

    expect(error.details).toMatchObject({ resource: 'client' });
  });
});
