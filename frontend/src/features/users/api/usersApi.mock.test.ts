import { beforeEach, describe, expect, it } from 'vitest';
import type { CreateUserInput } from '../../../shared/types/users';
import { resetUsersApiMock, usersApiMock } from './usersApi.mock';

/** A valid trainer account, changed per test. */
function trainerInput(overrides: Partial<CreateUserInput> = {}): CreateUserInput {
  return {
    name: 'Nuevo Entrenador',
    email: 'nuevo.entrenador@forjafit.demo',
    password: 'entrenador2026',
    role: 'trainer',
    specialty: 'CARDIO',
    ...overrides,
  };
}

beforeEach(() => {
  resetUsersApiMock();
});

describe('usersApiMock: list', () => {
  it('lists named accounts of every role', async () => {
    const result = await usersApiMock.listUsers();

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.every((user) => user.name.trim() !== '')).toBe(true);
    expect(new Set(result.data.map((user) => user.role))).toEqual(
      new Set(['administrator', 'trainer', 'client']),
    );
  });

  it('uses the same names as the account names mock for ids 10, 11, 12 and 20', async () => {
    const result = await usersApiMock.listUsers();

    if (!result.ok) throw new Error('list failed');
    const nameOf = (id: number) => result.data.find((user) => user.id === id)?.name;
    expect([nameOf(10), nameOf(11), nameOf(12), nameOf(20)]).toEqual([
      'Laura Pérez',
      'Carlos Gómez',
      'Marta Díaz',
      'Andrés Rivero',
    ]);
  });
});

describe('usersApiMock: create', () => {
  it('creates an active account with a trimmed name and a lowercase email', async () => {
    const result = await usersApiMock.createUser(
      trainerInput({ name: '  Laura Nueva  ', email: 'Laura.Nueva@ForjaFit.demo' }),
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data).toMatchObject({
      name: 'Laura Nueva',
      email: 'laura.nueva@forjafit.demo',
      role: 'trainer',
      status: 'active',
      trainerProfile: { specialty: 'CARDIO' },
    });
  });

  it('gives a trainer without specialty the backend default', async () => {
    const result = await usersApiMock.createUser(trainerInput({ specialty: '' }));

    if (!result.ok) throw new Error('create failed');
    expect(result.data.trainerProfile?.specialty).toBe('GENERAL');
  });

  it('rejects a blank name as invalid input on the name field', async () => {
    const result = await usersApiMock.createUser(trainerInput({ name: '   ' }));

    expect(result).toMatchObject({ ok: false, error: { code: 'invalidInput', field: 'name' } });
  });

  it('rejects a taken email with duplicateEmail (U-1)', async () => {
    const result = await usersApiMock.createUser(trainerInput({ email: 'admin@forjafit.demo' }));

    expect(result).toMatchObject({ ok: false, error: { code: 'duplicateEmail', field: 'email' } });
  });
});

describe('usersApiMock: update and deactivate', () => {
  it('renames an account and keeps the rest', async () => {
    const result = await usersApiMock.updateUser(2, { name: ' Marcos G. Soto ' });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data).toMatchObject({
      name: 'Marcos G. Soto',
      email: 'trainer@forjafit.demo',
      status: 'active',
    });
  });

  it('rejects a blank new name and leaves the account unchanged', async () => {
    const result = await usersApiMock.updateUser(2, { name: ' ' });
    const list = await usersApiMock.listUsers();

    expect(result).toMatchObject({ ok: false, error: { code: 'invalidInput' } });
    if (!list.ok) throw new Error('list failed');
    expect(list.data.find((user) => user.id === 2)?.name).toBe('Marcos García');
  });

  it('deactivates an account (soft delete)', async () => {
    const result = await usersApiMock.deactivateUser(3);
    const list = await usersApiMock.listUsers();

    expect(result.ok).toBe(true);
    if (!list.ok) throw new Error('list failed');
    expect(list.data.find((user) => user.id === 3)?.status).toBe('inactive');
  });

  it('answers notFound for an unknown account', async () => {
    const result = await usersApiMock.deactivateUser(99999);

    expect(result).toMatchObject({ ok: false, error: { code: 'notFound' } });
  });

  it('reactivates a deactivated account', async () => {
    const result = await usersApiMock.reactivateUser(5);
    const list = await usersApiMock.listUsers();

    expect(result).toMatchObject({ ok: true, data: { id: 5, status: 'active' } });
    if (!list.ok) throw new Error('list failed');
    expect(list.data.find((user) => user.id === 5)?.status).toBe('active');
  });

  it('answers notFound when reactivating an unknown account', async () => {
    const result = await usersApiMock.reactivateUser(99999);

    expect(result).toMatchObject({ ok: false, error: { code: 'notFound' } });
  });

  it('returns copies, so changing a result does not change the demo data', async () => {
    const first = await usersApiMock.listUsers();
    const changed = first.ok ? first.data[0] : undefined;
    if (changed === undefined) throw new Error('list failed');
    changed.name = 'Cambiado';

    const second = await usersApiMock.listUsers();

    if (!second.ok) throw new Error('list failed');
    expect(second.data[0]?.name).toBe('Valeria Ortiz');
  });
});
