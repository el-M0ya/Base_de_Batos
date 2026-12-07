import { describe, expect, it } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { renderWithProviders, screen, within } from '../../test/test-utils';
import { LandingPage } from './LandingPage';

function renderLandingPage() {
  return renderWithProviders(
    <MemoryRouter>
      <LandingPage />
    </MemoryRouter>,
  );
}

describe('LandingPage', () => {
  it('muestra el titular y el subtítulo del modelo', () => {
    renderLandingPage();

    expect(
      screen.getByRole('heading', { level: 1, name: 'Tu rutina, forjada con precisión.' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Rutinas generadas automáticamente/)).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: '¿Listo para tu próxima sesión?' }),
    ).toBeInTheDocument();
  });

  it('enlaza "Iniciar sesión" al login y no ofrece crear cuenta', () => {
    renderLandingPage();

    const signInLinks = screen.getAllByRole('link', { name: 'Iniciar sesión' });
    expect(signInLinks).toHaveLength(2);
    signInLinks.forEach((link) => expect(link).toHaveAttribute('href', '/login'));
    expect(screen.queryByRole('link', { name: /crear cuenta/i })).not.toBeInTheDocument();
  });

  it('muestra la distribución del programa con cada porcentaje antes de su nombre', () => {
    renderLandingPage();

    expect(screen.getByText('Distribución del programa')).toBeInTheDocument();
    const items = within(screen.getByRole('list'))
      .getAllByRole('listitem')
      .map((item) => item.textContent);
    expect(items).toEqual(['50% Fuerza', '30% Cardio', '20% Flex']);
  });
});
