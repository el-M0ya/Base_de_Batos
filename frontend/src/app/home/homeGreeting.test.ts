import { describe, expect, it } from 'vitest';
import type { AuthenticatedUser, UserCapabilities, UserRole } from '../../shared/types/roles';
import { formatToday, greetingFor, heroActionFor } from './homeGreeting';

function at(hour: number): Date {
  return new Date(2026, 11, 15, hour, 30);
}

function user(role: UserRole, capabilities: Partial<UserCapabilities> = {}): AuthenticatedUser {
  return {
    id: '7',
    email: 'ana@forjafit.cu',
    role,
    capabilities: { can_generate: false, can_validate: false, ...capabilities },
  };
}

describe('greetingFor', () => {
  it.each([
    [5, 'Buenos días'],
    [11, 'Buenos días'],
    [12, 'Buenas tardes'],
    [19, 'Buenas tardes'],
    [20, 'Buenas noches'],
    [2, 'Buenas noches'],
  ])('a las %i:30 dice "%s"', (hour, greeting) => {
    expect(greetingFor(at(hour))).toBe(greeting);
  });
});

describe('formatToday', () => {
  it('escribe el día de la semana con mayúscula, el día y el mes', () => {
    expect(formatToday(at(10))).toBe('Martes, 15 de diciembre');
  });
});

describe('heroActionFor', () => {
  it.each([
    ['administrator', {}, '/users'],
    ['client', {}, '/my-routine'],
    ['trainer', { can_generate: true, can_validate: true }, '/generate-routine'],
    ['trainer', { can_validate: true }, '/routines/review'],
  ] as const)('el rol %s %o abre %s', (role, capabilities, path) => {
    expect(heroActionFor(user(role, capabilities))?.to).toBe(path);
  });

  it('un entrenador sin permisos no tiene acción', () => {
    expect(heroActionFor(user('trainer'))).toBeNull();
  });
});
