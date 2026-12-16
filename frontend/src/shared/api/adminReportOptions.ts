import { httpClient } from './httpClient';

/** Raw user fields returned by the user directory endpoint. */
export interface DirectoryUser {
  id_user: string | number;
  name: string;
  email: string;
  role: string;
  active: boolean;
}

/** Raw workout-program fields returned by the program directory endpoint. */
export interface DirectoryProgram {
  id_workout_program: string | number;
  name: string;
}

/** Indexed user and program directory used by shared and feature APIs. */
export interface UserProgramDirectory {
  users: ReadonlyMap<string, DirectoryUser>;
  programs: ReadonlyMap<string, DirectoryProgram>;
}

/** One selectable user or program exposed to report filters. */
export interface AdminReportOption {
  id: string;
  name: string;
  email?: string;
}

/** Administrator filter choices for programs and active trainers. */
export interface AdminReportOptions {
  trainers: AdminReportOption[];
  programs: AdminReportOption[];
}

/** Loads the neutral user and program directory used for shared options. */
export async function loadUserProgramDirectory(): Promise<UserProgramDirectory> {
  const [users, programs] = await Promise.all([
    httpClient.get<DirectoryUser[]>('/users'),
    httpClient.get<DirectoryProgram[]>('/training-programs'),
  ]);
  return {
    users: new Map(users.map((user) => [String(user.id_user), user])),
    programs: new Map(programs.map((program) => [String(program.id_workout_program), program])),
  };
}

function byName(a: { name: string }, b: { name: string }): number {
  return a.name.localeCompare(b.name, 'es');
}

/** Loads all programs and active trainers for administrator report filters. */
export async function loadAdminReportOptions(): Promise<AdminReportOptions> {
  if (import.meta.env.VITE_API_MODE !== 'real') {
    return {
      trainers: [
        { id: 'user-trainer@forjafit.demo', name: 'Marcos García', email: 'trainer@forjafit.demo' },
        { id: 'user-chief@forjafit.demo', name: 'Ana Lorente', email: 'chief@forjafit.demo' },
      ],
      programs: [
        { id: '1', name: 'Fuerza general' },
        { id: '2', name: 'Movilidad y control articular' },
        { id: '3', name: 'Acondicionamiento general' },
      ],
    };
  }

  const directory = await loadUserProgramDirectory();
  const trainers = [...directory.users.values()]
    .filter((user) => user.active && user.role.toUpperCase() === 'TRAINER')
    .map((user): AdminReportOption => ({
      id: String(user.id_user),
      name: user.name,
      email: user.email,
    }))
    .sort(byName);
  const programs = [...directory.programs.values()]
    .map((program): AdminReportOption => ({
      id: String(program.id_workout_program),
      name: program.name,
    }))
    .sort(byName);
  return { trainers, programs };
}
