import { beforeEach, describe, expect, it } from 'vitest';
import { programAccessApiMock as api, resetProgramAccessApiMock } from './programAccessApi.mock';
import type { AuthorizationInput } from './types';

const TRAINER = 'user-trainer@forjafit.demo';
const CHIEF = 'user-chief@forjafit.demo';
const CLIENT = 'user-client@forjafit.demo';

/** A valid new authorization: Ana Lorente has none for program-2. */
const newAuthorization: AuthorizationInput = {
  trainerId: CHIEF,
  programId: 'program-2',
  scope: 'validate',
  startDate: '2026-12-04',
  endDate: '2027-12-03',
};

beforeEach(() => {
  resetProgramAccessApiMock();
});

describe('programAccessApiMock: queries', () => {
  it('offers only active trainers and clients, sorted by name', async () => {
    const options = await api.getOptions();

    expect(options.trainers.map((trainer) => trainer.name)).toEqual([
      'Ana Lorente',
      'Marcos García',
    ]);
    expect(options.clients.map((client) => client.name)).toEqual([
      'Carlos Mendieta',
      'Elena Valdés',
      'Rodrigo Ramos',
    ]);
    expect(options.programs).toHaveLength(4);
  });

  it('lists authorizations sorted by trainer and program, with names', async () => {
    const list = await api.listAuthorizations({});

    expect(list.map((item) => `${item.trainerName} · ${item.programName}`)).toEqual([
      'Ana Lorente · Fuerza de tren superior',
      'Ana Lorente · Movilidad y recuperación',
      // An inactive trainer keeps their records and their name.
      'Luis Pardo · Resistencia cardiovascular',
      'Marcos García · Fuerza de tren superior',
      'Marcos García · Hipertrofia general',
    ]);
  });

  it('filters authorizations by trainer and by program', async () => {
    const byTrainer = await api.listAuthorizations({ trainerId: TRAINER });
    const byBoth = await api.listAuthorizations({ trainerId: CHIEF, programId: 'program-1' });

    expect(byTrainer.map((item) => item.programId)).toEqual(['program-1', 'program-2']);
    expect(byBoth).toHaveLength(1);
    expect(byBoth[0]?.scope).toBe('both');
  });

  it("offers trainers every active client but only the demo trainer's programs", async () => {
    const options = await api.getEnrollmentOptions('trainer');
    const all = await api.getEnrollmentOptions('administrator');

    expect(options.clients).toEqual(all.clients);
    expect(options.programs.map((program) => program.id)).toEqual(['program-1', 'program-2']);
    expect(all.programs).toHaveLength(4);
  });

  it("hides enrollments outside the trainer's programs", async () => {
    const list = await api.listClientEnrollments('trainer', CLIENT);

    // Rodrigo is also enrolled in program-3 (Movilidad y recuperación).
    expect(list.map((item) => item.programName)).toEqual(['Fuerza de tren superior']);
  });

  it("lists a client's enrollments newest first and rejects unknown clients", async () => {
    const list = await api.listClientEnrollments('administrator', CLIENT);

    expect(list.map((item) => item.programName)).toEqual([
      'Movilidad y recuperación',
      'Fuerza de tren superior',
    ]);
    expect(await api.listClientEnrollments('administrator', 'client-3')).toEqual([]);
    await expect(api.listClientEnrollments('administrator', 'ghost')).rejects.toMatchObject({
      status: 404,
    });
  });
});

describe('programAccessApiMock: authorizations', () => {
  it('creates an authorization that then appears in the list', async () => {
    await api.createAuthorization(newAuthorization);

    const list = await api.listAuthorizations({ trainerId: CHIEF, programId: 'program-2' });
    expect(list).toEqual([
      { ...newAuthorization, trainerName: 'Ana Lorente', programName: 'Hipertrofia general' },
    ]);
  });

  it('rejects a second authorization for the same trainer and program', async () => {
    await expect(
      api.createAuthorization({ ...newAuthorization, programId: 'program-1' }),
    ).rejects.toMatchObject({ status: 409, code: 'DUPLICATE' });
  });

  it('rejects unknown trainers and programs like the foreign key does (422)', async () => {
    await expect(
      api.createAuthorization({ ...newAuthorization, trainerId: 'ghost' }),
    ).rejects.toMatchObject({ status: 422, code: 'REFERENCE_NOT_FOUND' });
    await expect(
      api.createAuthorization({ ...newAuthorization, programId: 'ghost' }),
    ).rejects.toMatchObject({ status: 422, code: 'REFERENCE_NOT_FOUND' });
  });

  it('rejects invalid dates and an end date before the start date', async () => {
    await expect(
      api.createAuthorization({ ...newAuthorization, startDate: '2026-02-30' }),
    ).rejects.toMatchObject({ status: 422, code: 'INVALID_DATE' });
    await expect(
      api.createAuthorization({ ...newAuthorization, endDate: '2026-12-03' }),
    ).rejects.toMatchObject({ status: 422, code: 'INVALID_DATE_RANGE' });
  });

  it('updates the scope and period of an existing authorization', async () => {
    await api.updateAuthorization({
      trainerId: TRAINER,
      programId: 'program-1',
      scope: 'both',
      startDate: '2026-09-01',
      endDate: '2027-08-31',
    });

    const [updated] = await api.listAuthorizations({ trainerId: TRAINER, programId: 'program-1' });
    expect(updated).toMatchObject({ scope: 'both', endDate: '2027-08-31' });
  });

  it('rejects updating or revoking an authorization that does not exist', async () => {
    await expect(api.updateAuthorization(newAuthorization)).rejects.toMatchObject({
      status: 404,
      code: 'AUTHORIZATION_NOT_FOUND',
    });
    await expect(
      api.deleteAuthorization({ trainerId: CHIEF, programId: 'program-2' }),
    ).rejects.toMatchObject({ status: 404, code: 'AUTHORIZATION_NOT_FOUND' });
  });

  it('revokes an authorization', async () => {
    await api.deleteAuthorization({ trainerId: CHIEF, programId: 'program-3' });

    const list = await api.listAuthorizations({ trainerId: CHIEF });
    expect(list.map((item) => item.programId)).toEqual(['program-1']);
  });
});

describe('programAccessApiMock: enrollments', () => {
  it('enrolls a client in a program', async () => {
    await api.createEnrollment({
      clientId: 'client-3',
      programId: 'program-4',
      enrollmentDate: '2026-12-04',
    });

    const list = await api.listClientEnrollments('administrator', 'client-3');
    expect(list).toEqual([
      {
        clientId: 'client-3',
        clientName: 'Elena Valdés',
        programId: 'program-4',
        programName: 'Resistencia cardiovascular',
        enrollmentDate: '2026-12-04',
      },
    ]);
  });

  it('rejects enrolling a client twice in the same program', async () => {
    await expect(
      api.createEnrollment({
        clientId: CLIENT,
        programId: 'program-1',
        enrollmentDate: '2026-12-04',
      }),
    ).rejects.toMatchObject({ status: 409, code: 'DUPLICATE' });
  });

  it('rejects unknown clients and programs (404) and invalid dates (422)', async () => {
    await expect(
      api.createEnrollment({
        clientId: 'ghost',
        programId: 'program-1',
        enrollmentDate: '2026-12-04',
      }),
    ).rejects.toMatchObject({ status: 404, code: 'REFERENCE_NOT_FOUND' });
    await expect(
      api.createEnrollment({ clientId: CLIENT, programId: 'ghost', enrollmentDate: '2026-12-04' }),
    ).rejects.toMatchObject({ status: 404, code: 'REFERENCE_NOT_FOUND' });
    await expect(
      api.createEnrollment({ clientId: CLIENT, programId: 'program-2', enrollmentDate: '' }),
    ).rejects.toMatchObject({ status: 422, code: 'INVALID_DATE' });
  });
});
