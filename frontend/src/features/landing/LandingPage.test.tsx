import { describe, expect, it } from 'vitest';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { renderWithProviders, screen } from '../../test/test-utils';
import { LandingPage } from './LandingPage';

function renderLandingPage() {
  return renderWithProviders(
    <MemoryRouter>
      <LandingPage />
    </MemoryRouter>,
  );
}

describe('LandingPage', () => {
  it('muestra el titular, la selección de espacios y el inicio de sesión', () => {
    renderLandingPage();

    expect(
      screen.getByRole('heading', { level: 1, name: 'Tu rutina, forjada con precisión.' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Rutinas generadas automáticamente/)).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: 'Tres espacios, un solo propósito.' }),
    ).toBeInTheDocument();
  });

  it('enlaza todos los accesos de inicio de sesión al login', () => {
    renderLandingPage();

    const signInLinks = screen.getAllByRole('link', { name: /Iniciar sesión/i });
    expect(signInLinks).toHaveLength(2);
    signInLinks.forEach((link) => expect(link).toHaveAttribute('href', '/login'));
    expect(screen.queryByRole('link', { name: /crear cuenta/i })).not.toBeInTheDocument();
  });

  it('cambia realmente el contenido al seleccionar una disciplina', async () => {
    const user = userEvent.setup();
    renderLandingPage();

    expect(screen.getByText('Potencia progresiva')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Metcon' }));

    expect(screen.getByRole('button', { name: 'Metcon' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('Trabajo sin pausa')).toBeInTheDocument();
    expect(screen.getByText('400')).toBeInTheDocument();
  });
});
