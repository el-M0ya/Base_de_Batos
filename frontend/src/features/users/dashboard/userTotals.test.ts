import { describe, expect, it } from 'vitest';
import type { AccountStatus, UserAccount } from '../../../shared/types/users';
import type { UserRole } from '../../../shared/types/roles';
import { countUsers } from './userTotals';

function account(id: number, role: UserRole, status: AccountStatus = 'active'): UserAccount {
  return { id, name: `Usuario ${id}`, email: `user${id}@forjafit.cu`, role, status };
}

describe('countUsers', () => {
  it('counts the active accounts per role and the deactivated ones apart', () => {
    const totals = countUsers([
      account(1, 'administrator'),
      account(2, 'trainer'),
      account(3, 'trainer'),
      account(4, 'client'),
      account(5, 'client', 'inactive'),
      account(6, 'trainer', 'inactive'),
    ]);

    expect(totals).toEqual({ active: 4, administrators: 1, trainers: 2, clients: 1, inactive: 2 });
  });

  it('returns zeros for an empty list', () => {
    expect(countUsers([])).toEqual({
      active: 0,
      administrators: 0,
      trainers: 0,
      clients: 0,
      inactive: 0,
    });
  });
});
