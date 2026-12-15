import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { renderWithQueryClient, screen, within } from '../../test/test-utils';
import type { AuthenticatedUser, UserCapabilities, UserRole } from '../../shared/types/roles';
import { DashboardView } from './DashboardView';

/** Stores a session like the login does, so `AuthProvider` starts with this user. */
function signIn(role: UserRole, capabilities: Partial<UserCapabilities> = {}, id = '7') {
  const user: AuthenticatedUser = {
    id,
    email: 'ana.garcia@forjafit.cu',
    role,
    capabilities: { can_generate: false, can_validate: false, ...capabilities },
  };
  sessionStorage.setItem('forjafit:token', 'test-token');
  sessionStorage.setItem('forjafit:user', JSON.stringify(user));
}

/** The cards load data and contain links, so they need a query client and a router. */
function renderDashboard() {
  return renderWithQueryClient(
    <MemoryRouter>
      <DashboardView />
    </MemoryRouter>,
  );
}

/** Titles of the cards on the page, in order. */
function cardTitles() {
  return screen
    .queryAllByRole('article')
    .map((card) => card.getAttribute('aria-labelledby'))
    .map((id) => (id === null ? '' : (document.getElementById(id)?.textContent ?? '')));
}

beforeEach(() => {
  // Only `Date` is faked, so queries and `findBy` keep their real timers.
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 15, 16, 0));
});

afterEach(() => {
  vi.useRealTimers();
  sessionStorage.clear();
});

describe('DashboardView', () => {
  it('saluda según la hora, con la fecha, el correo y qué muestra la página', () => {
    signIn('client');
    renderDashboard();

    expect(screen.getByRole('heading', { level: 1, name: 'Buenas tardes' })).toBeInTheDocument();
    expect(screen.getByText('Martes, 15 de diciembre')).toBeInTheDocument();
    expect(screen.getByText('ana.garcia@forjafit.cu')).toBeInTheDocument();
    expect(screen.getByText('Tu rutina de hoy y el estado de tus ajustes.')).toBeInTheDocument();
  });

  it('usa el nombre de la cuenta cuando la API lo conoce', async () => {
    // Account 10 is "Laura Pérez" in the account names mock.
    signIn('trainer', { can_generate: true }, '10');
    renderDashboard();

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Buenas tardes, Laura Pérez' }),
    ).toBeInTheDocument();
  });

  it.each([
    ['administrator', {}, 'Administrador'],
    ['trainer', { can_generate: true }, 'Entrenador'],
    ['trainer', { can_generate: true, can_validate: true }, 'Jefe de sala'],
    ['client', {}, 'Cliente'],
  ] as const)('muestra el rol %s %o como "%s"', (role, capabilities, label) => {
    signIn(role, capabilities);
    renderDashboard();

    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it.each([
    ['administrator', {}, 'Gestionar usuarios', '/users'],
    ['client', {}, 'Ver mi rutina', '/my-routine'],
    ['trainer', { can_generate: true }, 'Generar rutina', '/generate-routine'],
    ['trainer', { can_validate: true }, 'Revisar rutinas', '/routines/review'],
  ] as const)('el rol %s %o tiene la acción "%s"', (role, capabilities, label, path) => {
    signIn(role, capabilities);
    renderDashboard();

    expect(screen.getByRole('link', { name: label })).toHaveAttribute('href', path);
  });

  it('un entrenador tiene accesos rápidos para asignar rutinas e inscribir clientes', () => {
    signIn('trainer', { can_generate: true });
    renderDashboard();

    const shortcuts = within(screen.getByRole('navigation', { name: 'Accesos rápidos' }));
    expect(shortcuts.getByRole('link', { name: /Asignar rutina/ })).toHaveAttribute(
      'href',
      '/routine-assignments',
    );
    expect(shortcuts.getByRole('link', { name: /Inscribir cliente/ })).toHaveAttribute(
      'href',
      '/enrollments',
    );
  });

  it.each(['administrator', 'client'] as const)('el rol %s no tiene accesos rápidos', (role) => {
    signIn(role);
    renderDashboard();

    expect(screen.queryByRole('navigation', { name: 'Accesos rápidos' })).not.toBeInTheDocument();
  });

  it.each([
    ['administrator', {}, ['Usuarios activos', 'Cobertura de programas']],
    ['client', {}, ['Mi rutina actual', 'Mi última solicitud de ajuste']],
    ['trainer', { can_generate: true }, ['Mis rutinas', 'Ajustes asignados']],
    [
      'trainer',
      { can_generate: true, can_validate: true },
      ['Rutinas por revisar', 'Mis rutinas', 'Ajustes asignados'],
    ],
  ] as const)('el rol %s %o ve las tarjetas %o', (role, capabilities, titles) => {
    signIn(role, capabilities);
    renderDashboard();

    expect(cardTitles()).toEqual(titles);
  });
});
