import { describe, expect, it } from 'vitest';
import type { UserAccount } from '../../shared/types/users';
import {
  emptyUserForm,
  hasErrors,
  siteOptions,
  specialtyLabel,
  specialtyOptions,
  toCreateInput,
  toUpdateInput,
  userFormValuesFrom,
  validateUserForm,
  type UserFormValues,
} from './userForm';

const trainer: UserAccount = {
  id: 10,
  name: 'Laura Pérez',
  email: 'laura.perez@forjafit.demo',
  role: 'trainer',
  status: 'active',
  trainerProfile: { specialty: 'HIPERTROFIA' },
};

const client: UserAccount = {
  id: 4,
  name: 'Rodrigo Ramos',
  email: 'client@forjafit.demo',
  role: 'client',
  status: 'active',
  clientProfile: { age: 28, idSite: 1 },
};

/** A valid create form for a client, changed per test. */
function createValues(overrides: Partial<UserFormValues> = {}): UserFormValues {
  return {
    ...emptyUserForm(),
    name: 'Elena Valdés',
    email: 'elena@forjafit.demo',
    password: 'clave-segura-2026',
    role: 'client',
    age: '25',
    idSite: '2',
    ...overrides,
  };
}

describe('validateUserForm: name', () => {
  it('accepts a valid create form', () => {
    expect(hasErrors(validateUserForm(createValues(), 'create'))).toBe(false);
  });

  it('requires a name that is not only spaces, in both modes', () => {
    expect(validateUserForm(createValues({ name: '   ' }), 'create').name).toBe(
      'Escribe el nombre completo.',
    );
    expect(validateUserForm({ ...userFormValuesFrom(client), name: '' }, 'edit').name).toBe(
      'Escribe el nombre completo.',
    );
  });

  it('accepts 150 characters and rejects 151, ignoring outer spaces', () => {
    const max = 'a'.repeat(150);

    expect(validateUserForm(createValues({ name: ` ${max} ` }), 'create').name).toBeUndefined();
    expect(validateUserForm(createValues({ name: `${max}a` }), 'create').name).toBe(
      'El nombre puede tener como máximo 150 caracteres.',
    );
  });
});

describe('validateUserForm: create-only fields', () => {
  it('checks email, password and role when creating', () => {
    const errors = validateUserForm(
      createValues({ email: 'sin-arroba', password: '', role: '' }),
      'create',
    );

    expect(errors).toMatchObject({
      email: 'El correo no tiene un formato válido.',
      password: 'Escribe una contraseña.',
      role: 'Selecciona un rol válido.',
    });
  });

  it('asks for a password of at least 8 characters, like Configuración', () => {
    expect(validateUserForm(createValues({ password: 'corta' }), 'create').password).toBe(
      'Usa al menos 8 caracteres.',
    );
  });

  it('ignores email and password when editing, since they are not sent', () => {
    const values = { ...userFormValuesFrom(trainer), email: '', password: '' };

    expect(hasErrors(validateUserForm(values, 'edit'))).toBe(false);
  });
});

describe('validateUserForm: profiles', () => {
  it('asks clients for an age between 14 and 100 and a site number', () => {
    const errors = validateUserForm(createValues({ age: '13', idSite: '0' }), 'create');

    expect(errors.age).toBe('Escribe una edad entre 14 y 100 años.');
    expect(errors.idSite).toBe('Selecciona una sede.');
    expect(validateUserForm(createValues({ age: '101' }), 'create').age).toBeDefined();
    expect(validateUserForm(createValues({ age: '30.5' }), 'create').age).toBeDefined();
    expect(validateUserForm(createValues({ age: '14' }), 'create').age).toBeUndefined();
  });

  it('only accepts a listed specialty for a new trainer', () => {
    const values = createValues({ role: 'trainer', specialty: 'ROUTINE_EDITOR' });

    expect(validateUserForm(values, 'create').specialty).toBe(
      'Selecciona una especialidad de la lista.',
    );
    expect(
      validateUserForm({ ...values, specialty: 'CARDIO' }, 'create').specialty,
    ).toBeUndefined();
  });

  it('lets an edited trainer keep a specialty that is not listed', () => {
    const editor = { ...trainer, trainerProfile: { specialty: 'ROUTINE_EDITOR' } };

    expect(hasErrors(validateUserForm(userFormValuesFrom(editor), 'edit'))).toBe(false);
  });
});

describe('specialties', () => {
  it('labels backend values in Spanish and keeps unknown ones as they come', () => {
    expect(specialtyLabel('REHABILITACION')).toBe('Rehabilitación');
    expect(specialtyLabel('YOGA')).toBe('YOGA');
  });

  it('offers the five specialties, plus the current one when it is not listed', () => {
    expect(specialtyOptions('GENERAL').map((option) => option.value)).toEqual([
      'GENERAL',
      'HIPERTROFIA',
      'CARDIO',
      'REHABILITACION',
      'FUNCIONAL',
    ]);
    expect(specialtyOptions('ROUTINE_EDITOR').at(-1)).toEqual({
      value: 'ROUTINE_EDITOR',
      label: 'Editor de rutinas',
    });
  });
});

describe('siteOptions', () => {
  const sites = [
    { id: '1', name: 'Sede Vedado', address: 'Calle 23' },
    { id: '2', name: 'Sede Miramar', address: 'Avenida 5ta' },
  ];

  it('offers each site by name, with its id as the value', () => {
    expect(siteOptions(sites, '')).toEqual([
      { value: '1', label: 'Sede Vedado' },
      { value: '2', label: 'Sede Miramar' },
    ]);
  });

  it('adds the current site as "Sede #id" when it is not in the list', () => {
    expect(siteOptions(sites, '9').at(-1)).toEqual({ value: '9', label: 'Sede #9' });
    expect(siteOptions(sites, '2')).toHaveLength(2);
  });
});

describe('toCreateInput', () => {
  it('trims the name and email, and sends numbers and only the role profile', () => {
    expect(toCreateInput(createValues({ name: ' Elena Valdés ', specialty: 'CARDIO' }))).toEqual({
      name: 'Elena Valdés',
      email: 'elena@forjafit.demo',
      password: 'clave-segura-2026',
      role: 'client',
      age: 25,
      idSite: 2,
    });
    expect(toCreateInput(createValues({ role: 'trainer', specialty: 'CARDIO' }))).toEqual({
      name: 'Elena Valdés',
      email: 'elena@forjafit.demo',
      password: 'clave-segura-2026',
      role: 'trainer',
      specialty: 'CARDIO',
    });
  });
});

describe('toUpdateInput', () => {
  it('sends nothing when nothing changed', () => {
    expect(toUpdateInput(userFormValuesFrom(trainer), trainer)).toEqual({});
    expect(toUpdateInput(userFormValuesFrom(client), client)).toEqual({});
  });

  it('sends the trimmed new name and the changed specialty', () => {
    const values = {
      ...userFormValuesFrom(trainer),
      name: ' Laura Pérez Gil ',
      specialty: 'CARDIO',
    };

    expect(toUpdateInput(values, trainer)).toEqual({
      name: 'Laura Pérez Gil',
      trainerProfile: { specialty: 'CARDIO' },
    });
  });

  it('sends the whole client profile when only the age changes', () => {
    const values = { ...userFormValuesFrom(client), age: '29' };

    expect(toUpdateInput(values, client)).toEqual({ clientProfile: { age: 29, idSite: 1 } });
  });

  it('never sends a profile that does not match the role', () => {
    const values = { ...userFormValuesFrom(client), specialty: 'CARDIO' };

    expect(toUpdateInput(values, client)).toEqual({});
  });
});
