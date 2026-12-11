import type { UserAccount } from '../../../shared/types/users';

/** Account counts shown in the administrator's dashboard. */
export interface UserTotals {
  /** All active accounts. */
  active: number;
  /** Active administrators. */
  administrators: number;
  /** Active trainers (room chiefs included). */
  trainers: number;
  /** Active clients. */
  clients: number;
  /** Deactivated accounts (soft delete, RNF-11). */
  inactive: number;
}

/**
 * Counts the active accounts per role and the deactivated ones.
 *
 * @param users - Every account, as listed by `GET /users`.
 */
export function countUsers(users: readonly UserAccount[]): UserTotals {
  const active = users.filter((user) => user.status === 'active');
  return {
    active: active.length,
    administrators: active.filter((user) => user.role === 'administrator').length,
    trainers: active.filter((user) => user.role === 'trainer').length,
    clients: active.filter((user) => user.role === 'client').length,
    inactive: users.length - active.length,
  };
}
