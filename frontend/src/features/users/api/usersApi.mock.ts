import { messages } from '../../../shared/i18n/messages';
import type {
  CreateUserInput,
  UpdateUserInput,
  UserAccount,
  UserApiError,
  UserApiResult,
} from '../../../shared/types/users';
import type { UsersApi } from './types';

/**
 * Demo accounts. The data is fictitious.
 *
 * @remarks
 * Names match the other mocks so a person looks the same on every screen:
 * - by email, the people of the program access and routine assignment mocks
 *   (`trainer@` Marcos García, `chief@` Ana Lorente, `client@` Rodrigo Ramos...);
 * - by id, the trainers and the reviewer of `shared/api/accountNamesApi.mock.ts`
 *   (10, 11, 12 and 20), who sign the demo routines.
 */
const INITIAL_USERS: readonly UserAccount[] = [
  {
    id: 1,
    name: 'Valeria Ortiz',
    email: 'admin@forjafit.demo',
    role: 'administrator',
    status: 'active',
  },
  {
    id: 2,
    name: 'Marcos García',
    email: 'trainer@forjafit.demo',
    role: 'trainer',
    status: 'active',
    trainerProfile: { specialty: 'Fuerza y acondicionamiento' },
  },
  {
    id: 3,
    name: 'Ana Lorente',
    email: 'chief@forjafit.demo',
    role: 'trainer',
    status: 'active',
    trainerProfile: { specialty: 'Rehabilitación' },
  },
  {
    id: 4,
    name: 'Rodrigo Ramos',
    email: 'client@forjafit.demo',
    role: 'client',
    status: 'active',
    clientProfile: { age: 28, idSite: 1 },
  },
  {
    id: 5,
    name: 'Sofía Herrera',
    email: 'inactive@forjafit.demo',
    role: 'client',
    status: 'inactive',
    clientProfile: { age: 34, idSite: 2 },
  },
  {
    id: 6,
    name: 'Carlos Mendieta',
    email: 'carlos@forjafit.demo',
    role: 'client',
    status: 'active',
    clientProfile: { age: 41, idSite: 1 },
  },
  {
    id: 7,
    name: 'Elena Valdés',
    email: 'elena@forjafit.demo',
    role: 'client',
    status: 'active',
    clientProfile: { age: 25, idSite: 2 },
  },
  {
    id: 8,
    name: 'Luis Pardo',
    email: 'luis.pardo@forjafit.demo',
    role: 'trainer',
    status: 'inactive',
    trainerProfile: { specialty: 'Movilidad' },
  },
  {
    id: 10,
    name: 'Laura Pérez',
    email: 'laura.perez@forjafit.demo',
    role: 'trainer',
    status: 'active',
    trainerProfile: { specialty: 'Hipertrofia' },
  },
  {
    id: 11,
    name: 'Carlos Gómez',
    email: 'carlos.gomez@forjafit.demo',
    role: 'trainer',
    status: 'active',
    trainerProfile: { specialty: 'Resistencia' },
  },
  {
    id: 12,
    name: 'Marta Díaz',
    email: 'marta.diaz@forjafit.demo',
    role: 'trainer',
    status: 'active',
    trainerProfile: { specialty: 'Entrenamiento funcional' },
  },
  {
    id: 20,
    name: 'Andrés Rivero',
    email: 'andres.rivero@forjafit.demo',
    role: 'trainer',
    status: 'active',
    trainerProfile: { specialty: 'Fuerza' },
  },
];

/** Specialty the backend stores when a trainer is created without one. */
const DEFAULT_SPECIALTY = 'GENERAL';

/** Simulated network delay, in milliseconds. */
const SIMULATED_DELAY_MS = 400;

/** Accounts of the running demo; changes are lost on reload. */
let records: UserAccount[] = structuredClone([...INITIAL_USERS]);

/**
 * Restores the demo accounts, so each test starts from the same data.
 */
export function resetUsersApiMock(): void {
  records = structuredClone([...INITIAL_USERS]);
}

/** Answers a copy of the value after the simulated delay. */
function withDelay<T>(value: T): Promise<T> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(structuredClone(value)), SIMULATED_DELAY_MS);
  });
}

/** Failed result with the given error. */
function failure<T>(error: UserApiError): UserApiResult<T> {
  return { ok: false, error };
}

/** The email is already used by another account (U-1). */
function duplicateEmailError(email: string): UserApiError {
  return {
    code: 'duplicateEmail',
    message: messages.users.errors.duplicateEmail(email),
    field: 'email',
  };
}

/** No account has the given id. */
function notFoundError(): UserApiError {
  return { code: 'notFound', message: messages.users.errors.notFound };
}

/** The name is empty once trimmed, which the backend rejects with 422. */
function blankNameError(): UserApiError {
  return { code: 'invalidInput', message: messages.users.errors.invalidInput, field: 'name' };
}

/** In-memory users API, used without a backend and in tests. */
export const usersApiMock: UsersApi = {
  /** Lists every demo account. */
  listUsers(): Promise<UserApiResult<UserAccount[]>> {
    return withDelay({ ok: true, data: records });
  },

  /** Creates an account with a trimmed name and a lowercase email. */
  createUser(input: CreateUserInput): Promise<UserApiResult<UserAccount>> {
    const name = input.name.trim();
    const email = input.email.trim().toLowerCase();
    if (name === '') {
      return withDelay(failure(blankNameError()));
    }
    if (records.some((user) => user.email === email)) {
      return withDelay(failure(duplicateEmailError(email)));
    }

    const created: UserAccount = {
      id: Math.max(0, ...records.map((user) => user.id)) + 1,
      name,
      email,
      role: input.role,
      status: 'active',
    };
    if (input.role === 'trainer') {
      created.trainerProfile = { specialty: input.specialty?.trim() || DEFAULT_SPECIALTY };
    }
    if (input.role === 'client') {
      created.clientProfile = { age: input.age ?? 0, idSite: input.idSite ?? 1 };
    }

    records.push(created);
    return withDelay({ ok: true, data: created });
  },

  /** Changes only the given fields; profile fields apply to the matching role. */
  updateUser(id: number, input: UpdateUserInput): Promise<UserApiResult<UserAccount>> {
    const user = records.find((record) => record.id === id);
    if (user === undefined) {
      return withDelay(failure(notFoundError()));
    }
    if (input.name !== undefined && input.name.trim() === '') {
      return withDelay(failure(blankNameError()));
    }

    if (input.name !== undefined) {
      user.name = input.name.trim();
    }
    if (input.status !== undefined) {
      user.status = input.status;
    }
    if (input.specialty !== undefined && user.trainerProfile) {
      user.trainerProfile.specialty = input.specialty;
    }
    if (input.age !== undefined && user.clientProfile) {
      user.clientProfile.age = input.age;
    }
    if (input.idSite !== undefined && user.clientProfile) {
      user.clientProfile.idSite = input.idSite;
    }

    return withDelay({ ok: true, data: user });
  },

  /** Marks the account as inactive. */
  deactivateUser(id: number): Promise<UserApiResult<void>> {
    const user = records.find((record) => record.id === id);
    if (user === undefined) {
      return withDelay(failure(notFoundError()));
    }
    user.status = 'inactive';
    return withDelay({ ok: true, data: undefined });
  },
};
