import { afterEach, describe, expect, it, vi } from 'vitest';
import { httpClient } from '../../../shared/api/httpClient';
import { programAccessApi } from './programAccessApi';

/** `/users` as the backend sends it. */
const rawUsers = [
  { id_user: 1, name: 'Admin', email: 'admin@x.demo', role: 'ADMINISTRATOR', active: true },
  { id_user: 2, name: 'Marcos García', email: 'marcos@x.demo', role: 'TRAINER', active: true },
  { id_user: 3, name: 'Ana Lorente', email: 'ana@x.demo', role: 'TRAINER', active: true },
  { id_user: 4, name: 'Luis Pardo', email: 'luis@x.demo', role: 'TRAINER', active: false },
  { id_user: 5, name: 'Rodrigo Ramos', email: 'rodrigo@x.demo', role: 'CLIENT', active: true },
];

/** The proposed `GET /clients` (#204): active clients only. */
const rawClients = [{ id_user: 5, name: 'Rodrigo Ramos', email: 'rodrigo@x.demo' }];

/** `/training-programs` as the backend sends it. */
const rawPrograms = [
  { id_workout_program: 10, name: 'Movilidad' },
  { id_workout_program: 11, name: 'Fuerza' },
];

/**
 * Answers GET requests by path, as the backend would.
 *
 * @param extra - Responses for the paths under test.
 */
function stubGet(extra: Record<string, unknown>) {
  const responses: Record<string, unknown> = {
    '/users': rawUsers,
    '/clients': rawClients,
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

describe('programAccessApi: queries', () => {
  it('offers only active trainers and clients, sorted by name', async () => {
    stubGet({});

    const options = await programAccessApi.getOptions();

    expect(options.trainers).toEqual([
      { id: '3', name: 'Ana Lorente', email: 'ana@x.demo' },
      { id: '2', name: 'Marcos García', email: 'marcos@x.demo' },
    ]);
    expect(options.clients.map((client) => client.id)).toEqual(['5']);
    expect(options.programs).toEqual([
      { id: '11', name: 'Fuerza' },
      { id: '10', name: 'Movilidad' },
    ]);
  });

  it('offers enrollment clients from GET /clients and every program to administrators', async () => {
    const get = stubGet({});

    const options = await programAccessApi.getEnrollmentOptions('administrator');

    expect(get).not.toHaveBeenCalledWith('/users');
    expect(options.clients).toEqual([{ id: '5', name: 'Rodrigo Ramos', email: 'rodrigo@x.demo' }]);
    expect(options.programs.map((program) => program.id)).toEqual(['11', '10']);
  });

  it('offers trainers only their authorized programs to enroll in', async () => {
    stubGet({});

    const options = await programAccessApi.getEnrollmentOptions('trainer');

    expect(options.programs).toEqual([{ id: '11', name: 'Fuerza' }]);
  });

  it('joins names into authorizations, converts the flags and sorts the list', async () => {
    const get = stubGet({
      '/authorisations': [
        {
          id_trainer: 3,
          id_workout_program: 10,
          can_generate: false,
          can_validate: true,
          start_date: '2026-01-01',
          end_date: '2026-06-30',
        },
        {
          id_trainer: 2,
          id_workout_program: 11,
          can_generate: true,
          can_validate: true,
          start_date: '2026-09-01',
          end_date: null,
        },
        {
          id_trainer: 99,
          id_workout_program: 11,
          can_generate: true,
          can_validate: false,
          start_date: '2026-09-01',
          end_date: null,
        },
      ],
    });

    const list = await programAccessApi.listAuthorizations({ trainerId: '3' });

    expect(get).toHaveBeenCalledWith('/authorisations', {
      params: { id_trainer: 3, id_workout_program: undefined },
    });
    expect(list).toEqual([
      {
        trainerId: '99',
        trainerName: '#99',
        programId: '11',
        programName: 'Fuerza',
        scope: 'generate',
        startDate: '2026-09-01',
        endDate: null,
      },
      {
        trainerId: '3',
        trainerName: 'Ana Lorente',
        programId: '10',
        programName: 'Movilidad',
        scope: 'validate',
        startDate: '2026-01-01',
        endDate: '2026-06-30',
      },
      {
        trainerId: '2',
        trainerName: 'Marcos García',
        programId: '11',
        programName: 'Fuerza',
        scope: 'both',
        startDate: '2026-09-01',
        endDate: null,
      },
    ]);
  });

  it("joins names into a client's enrollments, newest first", async () => {
    const get = stubGet({
      '/enrolments/client/5': [
        { id_client: 5, id_workout_program: 11, enrollment_date: '2026-09-01' },
        { id_client: 5, id_workout_program: 10, enrollment_date: '2026-10-15' },
      ],
    });

    const list = await programAccessApi.listClientEnrollments('trainer', '5');

    expect(get).toHaveBeenCalledWith('/enrolments/client/5');
    // Client names come from GET /clients: trainers cannot read GET /users.
    expect(get).not.toHaveBeenCalledWith('/users');
    expect(list).toEqual([
      {
        clientId: '5',
        clientName: 'Rodrigo Ramos',
        programId: '10',
        programName: 'Movilidad',
        enrollmentDate: '2026-10-15',
      },
      {
        clientId: '5',
        clientName: 'Rodrigo Ramos',
        programId: '11',
        programName: 'Fuerza',
        enrollmentDate: '2026-09-01',
      },
    ]);
  });
});

describe('programAccessApi: mutations', () => {
  const input = {
    trainerId: '2',
    programId: '11',
    scope: 'generate',
    startDate: '2026-12-04',
    endDate: null,
  } as const;

  it('creates an authorization with numeric ids and both flags', async () => {
    const post = vi.spyOn(httpClient, 'post').mockResolvedValue({});

    await programAccessApi.createAuthorization(input);

    expect(post).toHaveBeenCalledWith('/authorisations', {
      id_trainer: 2,
      id_workout_program: 11,
      can_generate: true,
      can_validate: false,
      start_date: '2026-12-04',
      end_date: null,
    });
  });

  it('updates an authorization by its key, repeating the ids in the body', async () => {
    const put = vi.spyOn(httpClient, 'put').mockResolvedValue({});

    await programAccessApi.updateAuthorization({ ...input, scope: 'both', endDate: '2027-06-30' });

    expect(put).toHaveBeenCalledWith('/authorisations/2/11', {
      id_trainer: 2,
      id_workout_program: 11,
      can_generate: true,
      can_validate: true,
      start_date: '2026-12-04',
      end_date: '2027-06-30',
    });
  });

  it('revokes an authorization by its key', async () => {
    const remove = vi.spyOn(httpClient, 'delete').mockResolvedValue(undefined);

    await programAccessApi.deleteAuthorization({ trainerId: '2', programId: '11' });

    expect(remove).toHaveBeenCalledWith('/authorisations/2/11');
  });

  it('creates an enrollment with numeric ids', async () => {
    const post = vi.spyOn(httpClient, 'post').mockResolvedValue({});

    await programAccessApi.createEnrollment({
      clientId: '5',
      programId: '10',
      enrollmentDate: '2026-12-04',
    });

    expect(post).toHaveBeenCalledWith('/enrolments', {
      id_client: 5,
      id_workout_program: 10,
      enrollment_date: '2026-12-04',
    });
  });
});
