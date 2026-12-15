import type { AuthenticatedUser } from '../types/roles';
import { messages } from './messages';

/**
 * Name of the session's role, as the prototypes show it.
 *
 * @remarks
 * A trainer who can validate routines is shown as room chief ("Jefe de
 * sala"); the other roles use their own name. Shared by the Inicio role chip
 * and the app shell user card, so both always agree.
 *
 * @param user - Authenticated user.
 * @returns The Spanish role name.
 */
export function roleLabel(user: Pick<AuthenticatedUser, 'role' | 'capabilities'>): string {
  switch (user.role) {
    case 'administrator':
      return messages.roles.administrator;
    case 'trainer':
      return user.capabilities.can_validate ? messages.roles.roomChief : messages.roles.trainer;
    case 'client':
      return messages.roles.client;
  }
}
