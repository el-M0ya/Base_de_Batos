import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { ListCard } from './ListCard';

describe('ListCard', () => {
  it('renders the whole card as a link with its title, facts and trailing element', () => {
    render(
      <MemoryRouter>
        <ListCard
          to="/routines/31"
          title="Rutina #31"
          meta={['Fuerza general', 'Entrenador #4']}
          leading={<span>icono</span>}
          trailing={<span>Aprobada</span>}
        />
      </MemoryRouter>,
    );

    const link = screen.getByRole('link', { name: /Rutina #31/ });
    expect(link).toHaveAttribute('href', '/routines/31');
    expect(link).toHaveTextContent('Fuerza general');
    expect(link).toHaveTextContent('Entrenador #4');
    expect(link).toHaveTextContent('Aprobada');
    expect(link).toHaveTextContent('icono');
  });

  it('shows the eyebrow above the title and the note under the badge', () => {
    render(
      <MemoryRouter>
        <ListCard
          to="/routines/31"
          title="Rutina #31"
          eyebrow="Fuerza general"
          trailing={<span>Aprobada</span>}
          note="Creada el 12 nov 2025"
        />
      </MemoryRouter>,
    );

    const link = screen.getByRole('link', { name: /Rutina #31/ });
    expect(screen.getByText('Fuerza general')).toHaveClass('eyebrow');
    expect(screen.getByText('Fuerza general').nextElementSibling).toHaveTextContent('Rutina #31');
    expect(screen.getByText('Creada el 12 nov 2025')).toHaveClass('note');
    expect(link).toHaveClass('withNote');
  });

  it('leaves out the facts line when there are none', () => {
    render(
      <MemoryRouter>
        <ListCard to="/x" title="Solo título" />
      </MemoryRouter>,
    );

    expect(screen.getByRole('link', { name: 'Solo título' })).toBeInTheDocument();
  });
});
