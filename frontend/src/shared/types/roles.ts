/**
 * Roles persistidos y capacidades de sesión del usuario.
 *
 * @remarks
 * El informe persiste tres roles en `USER.rol`: administrador, entrenador y cliente.
 * El jefe de sala no es un rol persistido: es un entrenador con `can_validate = true`.
 * Las capacidades se derivan de `AUTHORISES` (puedeGenerar, puedeValidar) por programa.
 */
export type UserRole = 'administrator' | 'trainer' | 'client';

/**
 * Role of the staff who enroll clients and assign routines (#204).
 *
 * @remarks
 * Administrators see every program; trainers only the programs they hold an
 * active authorization on. The server applies that scope from the token; the
 * in-memory APIs receive the role to play it in the demo.
 */
export type StaffRole = Extract<UserRole, 'administrator' | 'trainer'>;

/**
 * Staff role of a signed-in user.
 *
 * @remarks
 * The enrollment and assignment routes only let administrators and trainers
 * in, so anything that is not a trainer is treated as an administrator.
 *
 * @param role - Persisted role of the session, or `undefined` when unknown.
 * @returns `'trainer'` for trainers, `'administrator'` otherwise.
 */
export function staffRoleOf(role: UserRole | undefined): StaffRole {
  return role === 'trainer' ? 'trainer' : 'administrator';
}

/**
 * Capacidades del usuario en la sesión actual.
 *
 * @remarks
 * `can_generate` permite generar rutinas; `can_validate` permite revisarlas.
 * Ambas son por programa y con vigencia, pero en la sesión se guarda el valor
 * derivado del usuario autenticado.
 */
export interface UserCapabilities {
  /** Puede generar rutinas en un programa. */
  can_generate: boolean;
  /** Puede validar (revisar/aprobar/rechazar) rutinas en un programa. */
  can_validate: boolean;
}

/**
 * Usuario autenticado, con rol y capacidades.
 */
export interface AuthenticatedUser {
  /** Identificador único del usuario. */
  id: string;
  /** Correo electrónico usado para iniciar sesión. */
  email: string;
  /** Rol persistido del usuario. */
  role: UserRole;
  /** Capacidades activas de la sesión. */
  capabilities: UserCapabilities;
}
