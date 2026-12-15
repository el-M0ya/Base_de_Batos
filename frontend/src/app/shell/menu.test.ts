/**
 * Tests of the app shell menu model (`src/app/shell/menu.ts`).
 */
import { describe, expect, it } from 'vitest';
import type { AuthenticatedUser, UserCapabilities, UserRole } from '../../shared/types/roles';
import {
  activeMenuPath,
  bottomNavEntries,
  breadcrumbFor,
  groupMenuEntries,
  visibleMenuEntries,
} from './menu';

function userWith(
  role: UserRole,
  capabilities: UserCapabilities = { can_generate: false, can_validate: false },
): AuthenticatedUser {
  return { id: `user-${role}`, email: `${role}@forjafit.demo`, role, capabilities };
}

const administrator = userWith('administrator');
const generatorTrainer = userWith('trainer', { can_generate: true, can_validate: true });
const plainTrainer = userWith('trainer');
const client = userWith('client');

/** Section titles and their labels, to compare a whole menu at once. */
function menuOf(user: AuthenticatedUser) {
  return groupMenuEntries(visibleMenuEntries(user)).map((section) => [
    section.title,
    section.entries.map((entry) => entry.label),
  ]);
}

describe('groupMenuEntries', () => {
  it('builds the administrator menu of the app shell prototype', () => {
    expect(menuOf(administrator)).toEqual([
      ['General', ['Inicio']],
      ['Gestión', ['Usuarios', 'Sedes', 'Programas', 'Grupos musculares', 'Autorizaciones']],
      ['Entrenamiento', ['Inscripciones', 'Asignación de rutinas', 'Ejercicios']],
      ['Análisis', ['Informes']],
    ]);
  });

  it('skips the management group for a client', () => {
    expect(menuOf(client)).toEqual([
      ['General', ['Inicio']],
      ['Entrenamiento', ['Mi rutina', 'Ajustes de rutina']],
      ['Análisis', ['Informes']],
    ]);
  });

  it('shows a trainer only the routine screens their capabilities allow', () => {
    const training = menuOf(plainTrainer).find(([title]) => title === 'Entrenamiento');
    expect(training).toEqual([
      'Entrenamiento',
      ['Inscripciones', 'Asignación de rutinas', 'Ajustes asignados', 'Ejercicios'],
    ]);
  });

  it.each([administrator, generatorTrainer, plainTrainer, client])(
    'leaves Configuración out of the menu of %o',
    (user) => {
      expect(visibleMenuEntries(user).map((entry) => entry.path)).not.toContain('/settings');
    },
  );
});

describe('bottomNavEntries', () => {
  it.each([
    [administrator, ['Inicio', 'Usuarios', 'Asignaciones', 'Informes']],
    [generatorTrainer, ['Inicio', 'Rutinas', 'Asignaciones', 'Ajustes']],
    [plainTrainer, ['Inicio', 'Asignaciones', 'Ajustes', 'Informes']],
    [client, ['Inicio', 'Mi rutina', 'Ajustes', 'Informes']],
  ])('gives %o four short tabs', (user, labels) => {
    const tabs = bottomNavEntries(visibleMenuEntries(user), user);
    expect(tabs.map((tab) => tab.shortLabel)).toEqual(labels);
  });
});

describe('activeMenuPath', () => {
  const trainerEntries = visibleMenuEntries(generatorTrainer);

  it.each([
    ['/', '/'],
    ['/routines', '/routines'],
    ['/routines/review', '/routines/review'],
    ['/routines/42', '/routines'],
    ['/reports/REP-04', '/reports'],
    ['/unknown', undefined],
  ])('highlights the most specific entry for %s', (pathname, expected) => {
    expect(activeMenuPath(pathname, trainerEntries)).toBe(expected);
  });
});

describe('breadcrumbFor', () => {
  it.each([
    ['/', { group: 'General', page: 'Inicio' }],
    ['/users', { group: 'Gestión', page: 'Usuarios' }],
    ['/routines/review', { group: 'Entrenamiento', page: 'Revisión de rutinas' }],
    ['/routines/42', { group: 'Entrenamiento', page: 'Rutinas' }],
    ['/reports/REP-04', { group: 'Análisis', page: 'Informes' }],
  ])('names the group and page of %s', (pathname, expected) => {
    expect(breadcrumbFor(pathname)).toEqual(expected);
  });

  it('shows only the page name for Configuración, which has no menu group', () => {
    expect(breadcrumbFor('/settings')).toEqual({ page: 'Configuración' });
  });

  it('has no breadcrumb on the not found page', () => {
    expect(breadcrumbFor('/does-not-exist')).toBeUndefined();
  });
});
