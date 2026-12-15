import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { DashboardEmpty } from './DashboardEmpty';
import { DashboardRow } from './DashboardRow';
import { DashboardRowList } from './DashboardRowList';

describe('DashboardRow', () => {
  it('es un enlace con el antetítulo, el título, los datos y el elemento final', () => {
    render(
      <MemoryRouter>
        <DashboardRowList label="Rutinas">
          <DashboardRow
            to="/routines/4"
            eyebrow="Fuerza y potencia"
            title="Pierna pesada"
            meta="Creada el 12 dic 2026"
            trailing={<span>Pendiente</span>}
          />
        </DashboardRowList>
      </MemoryRouter>,
    );

    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('href', '/routines/4');
    expect(link).toHaveTextContent('Fuerza y potenciaPierna pesadaCreada el 12 dic 2026Pendiente');
    expect(screen.getByRole('list', { name: 'Rutinas' })).toContainElement(link);
  });
});

describe('DashboardEmpty', () => {
  it('muestra el título y la descripción opcional', () => {
    render(<DashboardEmpty title="Todo al día." description="Nada pendiente." />);

    expect(screen.getByText('Todo al día.')).toBeInTheDocument();
    expect(screen.getByText('Nada pendiente.')).toBeInTheDocument();
  });
});
