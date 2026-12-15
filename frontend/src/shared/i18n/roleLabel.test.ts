import { describe, expect, it } from 'vitest';
import { roleLabel } from './roleLabel';

describe('roleLabel', () => {
  it.each([
    ['administrator', false, 'Administrador'],
    ['trainer', false, 'Entrenador'],
    ['trainer', true, 'Jefe de sala'],
    ['client', false, 'Cliente'],
  ] as const)('names %s (can_validate %s) as %s', (role, canValidate, expected) => {
    expect(
      roleLabel({ role, capabilities: { can_generate: false, can_validate: canValidate } }),
    ).toBe(expected);
  });
});
