import { describe, expect, it } from 'vitest';
import type { AuthenticatedUser, UserCapabilities, UserRole } from '../../shared/types/roles';
import { homeShortcutsFor } from './shortcutsForRole';

function user(role: UserRole, capabilities: Partial<UserCapabilities> = {}): AuthenticatedUser {
  return {
    id: '7',
    email: 'ana@forjafit.cu',
    role,
    capabilities: { can_generate: false, can_validate: false, ...capabilities },
  };
}

describe('homeShortcutsFor', () => {
  it.each([
    ['trainer', {}],
    ['trainer', { can_generate: true, can_validate: true }],
  ] as const)('el rol %s %o asigna rutinas e inscribe clientes', (role, capabilities) => {
    expect(homeShortcutsFor(user(role, capabilities)).map((shortcut) => shortcut.to)).toEqual([
      '/routine-assignments',
      '/enrollments',
    ]);
  });

  it.each(['administrator', 'client'] as const)('el rol %s no tiene accesos rápidos', (role) => {
    expect(homeShortcutsFor(user(role))).toEqual([]);
  });
});
