import { afterEach, describe, expect, it } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { renderWithQueryClient, screen } from '../test/test-utils';
import type { AuthenticatedUser, UserCapabilities, UserRole } from '../shared/types/roles';
import { DashboardView } from './DashboardView';

/** Stores a session like the login does, so `AuthProvider` starts with this user. */
function signIn(role: UserRole, capabilities: Partial<UserCapabilities> = {}) {
  const user: AuthenticatedUser = {
    id: '7',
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

afterEach(() => {
  sessionStorage.clear();
});

describe('DashboardView', () => {
  it('saluda con el correo y explica qué muestra la página', () => {
    signIn('client');
    renderDashboard();

    expect(
      screen.getByRole('heading', { level: 1, name: 'Hola, ana.garcia@forjafit.cu' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Esto es lo que tienes pendiente hoy.')).toBeInTheDocument();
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
    ['administrator', {}, ['Usuarios activos', 'Programas sin cobertura']],
    ['client', {}, ['Mi rutina actual', 'Mi última solicitud de ajuste']],
    ['trainer', { can_generate: true }, ['Ajustes asignados']],
    [
      'trainer',
      { can_generate: true, can_validate: true },
      ['Rutinas por revisar', 'Ajustes asignados'],
    ],
  ] as const)('el rol %s %o ve las tarjetas %o', (role, capabilities, titles) => {
    signIn(role, capabilities);
    renderDashboard();

    expect(cardTitles()).toEqual(titles);
  });
});
