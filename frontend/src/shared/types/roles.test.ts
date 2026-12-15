import { describe, expect, it } from 'vitest';
import { staffRoleOf } from './roles';

describe('staffRoleOf', () => {
  it('keeps trainers as trainers', () => {
    expect(staffRoleOf('trainer')).toBe('trainer');
  });

  it('treats every other session as an administrator', () => {
    expect(staffRoleOf('administrator')).toBe('administrator');
    expect(staffRoleOf(undefined)).toBe('administrator');
  });
});
