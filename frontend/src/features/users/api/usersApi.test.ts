import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../../shared/api/apiError';
import { httpClient } from '../../../shared/api/httpClient';
import type { CreateUserInput } from '../../../shared/types/users';
import { usersApi } from './usersApi';

/** `UserResponse` of a trainer, as the backend sends it. */
const rawTrainer = {
  id_user: 10,
  name: 'Laura Pérez',
  email: 'laura.perez@forjafit.demo',
  role: 'TRAINER',
  active: true,
  created_at: '2026-01-10T09:00:00',
  trainer: { id_trainer: 10, specialty: 'HIPERTROFIA' },
  client: null,
};

/** `UserResponse` of a deactivated client. */
const rawClient = {
  id_user: 5,
  name: 'Sofía Herrera',
  email: 'inactive@forjafit.demo',
  role: 'CLIENT',
  active: false,
  created_at: null,
  trainer: null,
  client: { id_client: 5, age: 34, id_site: 2 },
};

/** `UserResponse` of an administrator, without profiles. */
const rawAdmin = {
  id_user: 1,
  name: 'Valeria Ortiz',
  email: 'admin@forjafit.demo',
  role: 'ADMIN',
  active: true,
  created_at: null,
};

/** A valid create input for a role. */
function createInput(overrides: Partial<CreateUserInput> = {}): CreateUserInput {
  return {
    name: '  Laura Pérez ',
    email: ' Laura.Perez@ForjaFit.demo ',
    password: 'clave-segura-2026',
    role: 'trainer',
    ...overrides,
  };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('usersApi: list', () => {
  it('maps roles, status and profiles from GET /users', async () => {
    const get = vi.spyOn(httpClient, 'get').mockResolvedValue([rawAdmin, rawTrainer, rawClient]);

    const result = await usersApi.listUsers();

    expect(get).toHaveBeenCalledWith('/users');
    expect(result).toEqual({
      ok: true,
      data: [
        {
          id: 1,
          name: 'Valeria Ortiz',
          email: 'admin@forjafit.demo',
          role: 'administrator',
          status: 'active',
        },
        {
          id: 10,
          name: 'Laura Pérez',
          email: 'laura.perez@forjafit.demo',
          role: 'trainer',
          status: 'active',
          trainerProfile: { specialty: 'HIPERTROFIA' },
        },
        {
          id: 5,
          name: 'Sofía Herrera',
          email: 'inactive@forjafit.demo',
          role: 'client',
          status: 'inactive',
          clientProfile: { age: 34, idSite: 2 },
        },
      ],
    });
  });

  it('fails with the load text when a role is unknown', async () => {
    vi.spyOn(httpClient, 'get').mockResolvedValue([{ ...rawAdmin, role: 'OWNER' }]);

    const result = await usersApi.listUsers();

    expect(result).toEqual({
      ok: false,
      error: { code: 'server', message: 'No se pudieron cargar los usuarios.' },
    });
  });

  it('answers forbidden when the backend refuses a non-administrator', async () => {
    vi.spyOn(httpClient, 'get').mockRejectedValue(new ApiError(403, 'only administrators...'));

    const result = await usersApi.listUsers();

    expect(result).toMatchObject({ ok: false, error: { code: 'forbidden' } });
  });

  it('keeps the network text when the backend cannot be reached', async () => {
    vi.spyOn(httpClient, 'get').mockRejectedValue(new ApiError(0, 'Sin conexión.'));

    const result = await usersApi.listUsers();

    expect(result).toEqual({ ok: false, error: { code: 'server', message: 'Sin conexión.' } });
  });
});

describe('usersApi: create', () => {
  it('sends a trimmed name, a lowercase email, the backend role and the trainer profile', async () => {
    const post = vi.spyOn(httpClient, 'post').mockResolvedValue(rawTrainer);

    const result = await usersApi.createUser(createInput({ specialty: 'HIPERTROFIA' }));

    expect(post).toHaveBeenCalledWith('/users', {
      name: 'Laura Pérez',
      email: 'laura.perez@forjafit.demo',
      password: 'clave-segura-2026',
      role: 'TRAINER',
      trainer: { specialty: 'HIPERTROFIA' },
    });
    expect(result).toMatchObject({ ok: true, data: { id: 10, name: 'Laura Pérez' } });
  });

  it('always sends a trainer profile, with the default specialty when none is given', async () => {
    const post = vi.spyOn(httpClient, 'post').mockResolvedValue(rawTrainer);

    await usersApi.createUser(createInput({ specialty: '  ' }));

    expect(post.mock.calls[0]?.[1]).toMatchObject({ trainer: { specialty: 'GENERAL' } });
  });

  it('sends the client profile with age and site, and no profile for administrators', async () => {
    const post = vi.spyOn(httpClient, 'post').mockResolvedValue(rawClient);

    await usersApi.createUser(createInput({ role: 'client', age: 34, idSite: 2 }));
    await usersApi.createUser(createInput({ role: 'administrator', specialty: 'CARDIO' }));

    expect(post.mock.calls[0]?.[1]).toMatchObject({
      role: 'CLIENT',
      client: { age: 34, id_site: 2 },
    });
    expect(post.mock.calls[0]?.[1]).not.toHaveProperty('trainer');
    expect(post.mock.calls[1]?.[1]).toEqual({
      name: 'Laura Pérez',
      email: 'laura.perez@forjafit.demo',
      password: 'clave-segura-2026',
      role: 'ADMIN',
    });
  });

  it('reads a 409 as a taken email, on the email field', async () => {
    vi.spyOn(httpClient, 'post').mockRejectedValue(new ApiError(409, 'email already exists'));

    const result = await usersApi.createUser(createInput());

    expect(result).toEqual({
      ok: false,
      error: {
        code: 'duplicateEmail',
        message: 'Ya existe una cuenta con el correo "laura.perez@forjafit.demo".',
        field: 'email',
      },
    });
  });

  it('reads a 422 as invalid input and a 500 as a failed creation', async () => {
    vi.spyOn(httpClient, 'post')
      .mockRejectedValueOnce(new ApiError(422, 'Unprocessable'))
      .mockRejectedValueOnce(new ApiError(500, 'Internal Server Error'));

    const invalid = await usersApi.createUser(createInput());
    const failed = await usersApi.createUser(createInput());

    expect(invalid).toEqual({
      ok: false,
      error: { code: 'invalidInput', message: 'Revisa los datos de la cuenta.' },
    });
    expect(failed).toEqual({
      ok: false,
      error: { code: 'server', message: 'No se pudo crear la cuenta.' },
    });
  });
});

describe('usersApi: update and deactivate', () => {
  it('sends only the changed fields to PATCH /users/{id}', async () => {
    const patch = vi.spyOn(httpClient, 'patch').mockResolvedValue(rawClient);

    const result = await usersApi.updateUser(5, {
      name: ' Sofía Herrera ',
      status: 'inactive',
      clientProfile: { age: 34, idSite: 2 },
    });

    expect(patch).toHaveBeenCalledWith('/users/5', {
      name: 'Sofía Herrera',
      active: false,
      client: { age: 34, id_site: 2 },
    });
    expect(result).toMatchObject({ ok: true, data: { id: 5, status: 'inactive' } });
  });

  it('sends a new password set by the administrator', async () => {
    const patch = vi.spyOn(httpClient, 'patch').mockResolvedValue(rawTrainer);

    await usersApi.updateUser(10, { password: 'nueva-clave-2026' });

    expect(patch).toHaveBeenCalledWith('/users/10', { password: 'nueva-clave-2026' });
  });

  it('sends the trainer profile alone when only the specialty changes', async () => {
    const patch = vi.spyOn(httpClient, 'patch').mockResolvedValue(rawTrainer);

    await usersApi.updateUser(10, { trainerProfile: { specialty: 'CARDIO' } });

    expect(patch).toHaveBeenCalledWith('/users/10', { trainer: { specialty: 'CARDIO' } });
  });

  it('answers notFound for a 404 and does not read a 409 as a taken email', async () => {
    vi.spyOn(httpClient, 'patch')
      .mockRejectedValueOnce(new ApiError(404, 'user 99 not found'))
      .mockRejectedValueOnce(new ApiError(409, 'role change requires a profile'));

    const missing = await usersApi.updateUser(99, { name: 'Ana' });
    const conflict = await usersApi.updateUser(10, { name: 'Ana' });

    expect(missing).toMatchObject({ ok: false, error: { code: 'notFound' } });
    expect(conflict).toMatchObject({ ok: false, error: { code: 'invalidInput' } });
  });

  it('deactivates with DELETE /users/{id}', async () => {
    const remove = vi.spyOn(httpClient, 'delete').mockResolvedValue(rawClient);

    const result = await usersApi.deactivateUser(5);

    expect(remove).toHaveBeenCalledWith('/users/5');
    expect(result).toEqual({ ok: true, data: undefined });
  });

  it('reactivates with PATCH /users/{id}/activate and returns the active account', async () => {
    const patch = vi.spyOn(httpClient, 'patch').mockResolvedValue({ ...rawClient, active: true });

    const result = await usersApi.reactivateUser(5);

    expect(patch).toHaveBeenCalledWith('/users/5/activate');
    expect(result).toMatchObject({ ok: true, data: { status: 'active' } });
  });

  it('explains a failed reactivation', async () => {
    vi.spyOn(httpClient, 'patch').mockRejectedValue(new ApiError(500, 'boom'));

    const result = await usersApi.reactivateUser(5);

    expect(result).toEqual({
      ok: false,
      error: { code: 'server', message: 'No se pudo reactivar la cuenta.' },
    });
  });
});
