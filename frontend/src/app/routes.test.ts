/**
 * Pruebas unitarias del registro de rutas (`src/app/routes.ts`).
 *
 * @remarks
 * Cubre `isMenuEntryVisible` para cada combinación de rol y capacidad que
 * define el menú de navegación de E3-05.
 */
import { describe, expect, it } from 'vitest';
import type { MenuEntry } from './routes';
import { isMenuEntryVisible, menuEntries, routes } from './routes';
import type { UserRole, UserCapabilities } from '../shared/types/roles';
import { RoutineListContainer } from '../features/routines/list/RoutineListContainer';
import { RoutineDetailContainer } from '../features/routines/detail/RoutineDetailContainer';
import { RoutineGenerationPage } from '../features/routine-generation/RoutineGenerationPage';
import { RoutineAssignmentPage } from '../features/routine-assignment/RoutineAssignmentPage';
import { SettingsPage } from '../features/settings/SettingsPage';

function sessionWith(
  role: UserRole,
  capabilities: UserCapabilities,
): { hasRole: (r: UserRole) => boolean; hasCapability: (c: keyof UserCapabilities) => boolean } {
  return {
    hasRole: (r: UserRole) => r === role,
    hasCapability: (c: keyof UserCapabilities) => capabilities[c] === true,
  };
}

/** Devuelve la entrada de menú para una ruta, o lanza si no existe. */
function entryFor(path: string): MenuEntry {
  const entry = menuEntries.find((e) => e.path === path);
  if (!entry) {
    throw new Error(`No menu entry registered for path ${path}`);
  }
  return entry;
}

describe('isMenuEntryVisible', () => {
  it('muestra la ruta de inicio a cualquier usuario autenticado', () => {
    const home = entryFor('/');
    expect(
      isMenuEntryVisible(
        home,
        () => false,
        () => false,
      ),
    ).toBe(true);
  });

  it('entrenador ve Ejercicios y Rutinas, pero no administración', () => {
    const { hasRole, hasCapability } = sessionWith('trainer', {
      can_generate: true,
      can_validate: false,
    });

    const exercises = entryFor('/exercises');
    const routines = entryFor('/routines');
    const users = entryFor('/users');
    const reports = entryFor('/reports');

    expect(isMenuEntryVisible(exercises, hasRole, hasCapability)).toBe(true);
    expect(isMenuEntryVisible(routines, hasRole, hasCapability)).toBe(true);
    expect(isMenuEntryVisible(users, hasRole, hasCapability)).toBe(false);
    expect(isMenuEntryVisible(reports, hasRole, hasCapability)).toBe(true);
  });

  it('jefe de sala ve Ejercicios, Informes y Rutinas con can_validate', () => {
    const { hasRole, hasCapability } = sessionWith('trainer', {
      can_generate: false,
      can_validate: true,
    });

    const exercises = entryFor('/exercises');
    const routines = entryFor('/routines');

    expect(isMenuEntryVisible(exercises, hasRole, hasCapability)).toBe(true);
    expect(isMenuEntryVisible(routines, hasRole, hasCapability)).toBe(true);
  });

  it('cliente solo ve Inicio e Informes', () => {
    const { hasRole, hasCapability } = sessionWith('client', {
      can_generate: false,
      can_validate: false,
    });

    const home = entryFor('/');
    const reports = entryFor('/reports');
    const exercises = entryFor('/exercises');
    const users = entryFor('/users');

    expect(isMenuEntryVisible(home, hasRole, hasCapability)).toBe(true);
    expect(isMenuEntryVisible(reports, hasRole, hasCapability)).toBe(true);
    expect(isMenuEntryVisible(exercises, hasRole, hasCapability)).toBe(false);
    expect(isMenuEntryVisible(users, hasRole, hasCapability)).toBe(false);
  });

  it('administrador ve todas las entradas de administración', () => {
    const { hasRole, hasCapability } = sessionWith('administrator', {
      can_generate: false,
      can_validate: false,
    });

    const users = entryFor('/users');
    const sites = entryFor('/sites');
    const programs = entryFor('/programs');
    const muscleGroups = entryFor('/muscle-groups');

    expect(isMenuEntryVisible(users, hasRole, hasCapability)).toBe(true);
    expect(isMenuEntryVisible(sites, hasRole, hasCapability)).toBe(true);
    expect(isMenuEntryVisible(programs, hasRole, hasCapability)).toBe(true);
    expect(isMenuEntryVisible(muscleGroups, hasRole, hasCapability)).toBe(true);
  });
});

describe('adjustment entries (E8-08)', () => {
  const noCapabilities = { can_generate: false, can_validate: false };

  it.each([
    ['client', noCapabilities, true, false],
    ['trainer', { can_generate: true, can_validate: false }, false, true],
    ['trainer', { can_generate: false, can_validate: true }, false, true],
    ['administrator', noCapabilities, false, false],
  ] as const)(
    '%s %o: requests %s, assigned %s',
    (role, capabilities, seesRequests, seesAssigned) => {
      const { hasRole, hasCapability } = sessionWith(role, capabilities);

      expect(isMenuEntryVisible(entryFor('/adjustments'), hasRole, hasCapability)).toBe(
        seesRequests,
      );
      expect(isMenuEntryVisible(entryFor('/assigned-adjustments'), hasRole, hasCapability)).toBe(
        seesAssigned,
      );
    },
  );
});

describe('program access entries (E5-05)', () => {
  const noCapabilities = { can_generate: false, can_validate: false };

  it.each([
    ['administrator', noCapabilities, true],
    ['trainer', { can_generate: true, can_validate: true }, false],
    ['client', noCapabilities, false],
  ] as const)('%s %o sees authorizations: %s', (role, capabilities, expected) => {
    const { hasRole, hasCapability } = sessionWith(role, capabilities);

    expect(isMenuEntryVisible(entryFor('/authorizations'), hasRole, hasCapability)).toBe(expected);
  });

  it.each([
    ['administrator', noCapabilities, true],
    ['trainer', { can_generate: true, can_validate: false }, true],
    ['trainer', noCapabilities, true],
    ['client', noCapabilities, false],
  ] as const)('%s %o sees enrollments (#204): %s', (role, capabilities, expected) => {
    const { hasRole, hasCapability } = sessionWith(role, capabilities);

    expect(isMenuEntryVisible(entryFor('/enrollments'), hasRole, hasCapability)).toBe(expected);
  });
});

describe('menuEntries', () => {
  it('keeps detail routes such as /reports/:id out of the menu', () => {
    const paths = menuEntries.map((entry) => entry.path);
    expect(paths).not.toContain('/reports/:id');
    expect(paths).toContain('/reports');
  });
});

describe('rutas de rutinas', () => {
  function routeFor(path: string) {
    const route = routes.find((candidate) => candidate.path === path);
    if (route === undefined) throw new Error(`No route registered for ${path}`);
    return route;
  }

  it('registra el listado para entrenadores con generación o validación', () => {
    const listRoute = routeFor('/routines');
    const validator = sessionWith('trainer', {
      can_generate: false,
      can_validate: true,
    });

    expect(listRoute.element).toBe(RoutineListContainer);
    expect(listRoute.roles).toEqual(['trainer']);
    expect(listRoute.capabilities).toEqual(['can_generate', 'can_validate']);
    expect(isMenuEntryVisible(listRoute, validator.hasRole, validator.hasCapability)).toBe(true);

    const administrator = sessionWith('administrator', {
      can_generate: true,
      can_validate: true,
    });
    expect(isMenuEntryVisible(listRoute, administrator.hasRole, administrator.hasCapability)).toBe(
      false,
    );
  });

  it('registra el detalle oculto del menú para quien genera o valida', () => {
    const detailRoute = routeFor('/routines/:id');
    const withoutPermissions = sessionWith('trainer', {
      can_generate: false,
      can_validate: false,
    });

    expect(detailRoute.element).toBe(RoutineDetailContainer);
    expect(detailRoute.roles).toEqual(['trainer']);
    expect(detailRoute.capabilities).toEqual(['can_generate', 'can_validate']);
    expect(detailRoute.hideInMenu).toBe(true);
    expect(menuEntries.some((entry) => entry.path === detailRoute.path)).toBe(false);
    expect(
      isMenuEntryVisible(detailRoute, withoutPermissions.hasRole, withoutPermissions.hasCapability),
    ).toBe(false);
  });

  it('registra la consulta de rutina activa solo para clientes', () => {
    const clientRoutineRoute = routes.find((route) => route.path === '/my-routine');
    expect(clientRoutineRoute).toBeDefined();
    if (clientRoutineRoute === undefined) throw new Error('Missing client routine route');
    expect(clientRoutineRoute.roles).toEqual(['client']);

    expect(
      isMenuEntryVisible(
        clientRoutineRoute,
        sessionWith('client', { can_generate: false, can_validate: false }).hasRole,
        sessionWith('client', { can_generate: false, can_validate: false }).hasCapability,
      ),
    ).toBe(true);
    for (const role of ['trainer', 'administrator'] as const) {
      const session = sessionWith(role, { can_generate: true, can_validate: true });
      expect(isMenuEntryVisible(clientRoutineRoute, session.hasRole, session.hasCapability)).toBe(
        false,
      );
    }
  });
});

describe('routine generation route', () => {
  it.each([
    ['trainer', { can_generate: true, can_validate: false }, true],
    ['trainer', { can_generate: false, can_validate: true }, false],
    ['administrator', { can_generate: true, can_validate: true }, false],
    ['client', { can_generate: false, can_validate: false }, false],
  ] as const)('%s %o sees the generation form: %s', (role, capabilities, expected) => {
    const { hasRole, hasCapability } = sessionWith(role, capabilities);

    expect(routes.find((route) => route.path === '/generate-routine')?.element).toBe(
      RoutineGenerationPage,
    );
    expect(isMenuEntryVisible(entryFor('/generate-routine'), hasRole, hasCapability)).toBe(
      expected,
    );
  });
});

describe('routine assignment route (E8-03, #204)', () => {
  it.each([
    ['administrator', { can_generate: false, can_validate: false }, true],
    ['trainer', { can_generate: true, can_validate: true }, true],
    ['trainer', { can_generate: false, can_validate: false }, true],
    ['client', { can_generate: false, can_validate: false }, false],
  ] as const)('%s %o sees the assignment screen: %s', (role, capabilities, expected) => {
    const { hasRole, hasCapability } = sessionWith(role, capabilities);

    expect(routes.find((route) => route.path === '/routine-assignments')?.element).toBe(
      RoutineAssignmentPage,
    );
    expect(isMenuEntryVisible(entryFor('/routine-assignments'), hasRole, hasCapability)).toBe(
      expected,
    );
  });
});

describe('settings route', () => {
  it('is open to every signed-in user and stays out of the menu', () => {
    const route = routes.find((candidate) => candidate.path === '/settings');

    expect(route?.element).toBe(SettingsPage);
    expect(route?.roles).toBeUndefined();
    expect(route?.capabilities).toBeUndefined();
    expect(route?.public).toBeUndefined();
    expect(menuEntries.map((entry) => entry.path)).not.toContain('/settings');
  });
});
