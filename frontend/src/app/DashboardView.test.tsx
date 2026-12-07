import { afterEach, describe, expect, it } from 'vitest';
import { renderWithProviders, screen } from '../test/test-utils';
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

afterEach(() => {
  sessionStorage.clear();
});

describe('DashboardView', () => {
  it('saluda con el correo y explica qué muestra la página', () => {
    signIn('client');
    renderWithProviders(<DashboardView />);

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
    renderWithProviders(<DashboardView />);

    expect(screen.getByText(label)).toBeInTheDocument();
  });
});
