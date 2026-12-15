import type { ProgramOption } from '../types/programOption';
import type { StaffRole } from '../types/roles';
import type { PersonOption } from '../types/users';
import { httpClient } from './httpClient';

/**
 * Clients the staff can pick. Proposed in backend issue #204, for
 * administrators and trainers; `GET /users` stays administrator-only.
 */
const CLIENTS_ENDPOINT = '/clients';
/** Every workout program, for administrators. */
const PROGRAMS_ENDPOINT = '/training-programs';
/** Programs the signed-in trainer holds an active authorization on. */
const AUTHORIZED_PROGRAMS_ENDPOINT = '/training-programs/authorized';

/** One row of the proposed `GET /clients`: active client accounts only. */
interface RawClient {
  id_user: string | number;
  name: string;
  email: string;
}

/** Program fields read from both program endpoints. */
interface RawProgram {
  id_workout_program: string | number;
  name: string;
}

/** Sorts by display name, following Spanish alphabetical order. */
function byName(a: { name: string }, b: { name: string }): number {
  return a.name.localeCompare(b.name, 'es');
}

/**
 * Loads the active clients the staff can enroll or assign routines to.
 *
 * @remarks
 * Trainers see every active client, not only those of their programs:
 * enrolling means picking someone who is not in the program yet.
 *
 * @returns Clients sorted by name.
 */
export async function loadClientOptions(): Promise<PersonOption[]> {
  const rows = await httpClient.get<RawClient[]>(CLIENTS_ENDPOINT);
  return rows
    .map((row) => ({ id: String(row.id_user), name: row.name, email: row.email }))
    .sort(byName);
}

/**
 * Loads the programs a staff member works with.
 *
 * @param role - Administrators get every program; trainers only their authorized ones.
 * @returns Programs sorted by name.
 */
export async function loadProgramOptions(role: StaffRole): Promise<ProgramOption[]> {
  const rows = await httpClient.get<RawProgram[]>(
    role === 'trainer' ? AUTHORIZED_PROGRAMS_ENDPOINT : PROGRAMS_ENDPOINT,
  );
  return rows.map((row) => ({ id: String(row.id_workout_program), name: row.name })).sort(byName);
}
