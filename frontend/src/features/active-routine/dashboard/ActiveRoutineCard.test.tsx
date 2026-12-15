import { describe, expect, it } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { renderWithQueryClient, screen, within } from '../../../test/test-utils';
import { ActiveRoutineCard } from './ActiveRoutineCard';

// Demo client of the in-memory API: the only one with an active routine.
const DEMO_CLIENT_ID = 'user-client@forjafit.demo';

function renderCard(clientId: string) {
  return renderWithQueryClient(
    <MemoryRouter>
      <ActiveRoutineCard clientId={clientId} />
    </MemoryRouter>,
  );
}

describe('ActiveRoutineCard', () => {
  it('muestra el programa, la intensidad, cada ejercicio y las fechas', async () => {
    renderCard(DEMO_CLIENT_ID);

    expect(await screen.findByText('Fuerza y potencia')).toBeInTheDocument();
    expect(screen.getByText('Cuerpo completo · nivel medio')).toBeInTheDocument();
    expect(screen.getByText('Intensidad media · 6 ejercicios')).toBeInTheDocument();

    const exercises = within(screen.getByRole('list', { name: 'Ejercicios de la rutina' }));
    const rows = exercises.getAllByRole('listitem');
    expect(rows).toHaveLength(6);
    expect(rows[0]).toHaveTextContent('Sentadilla con barra');
    expect(rows[0]).toHaveTextContent('4 series × 10 repeticiones');
    expect(rows[0]).toHaveTextContent('90 s de descanso');

    expect(screen.getByText(/^Desde el .+ · Sin fecha de fin$/)).toBeInTheDocument();
  });

  it('sin rutina activa muestra el mensaje vacío', async () => {
    renderCard('client-without-routine');

    expect(await screen.findByText('Aún no tienes una rutina asignada.')).toBeInTheDocument();
    expect(screen.getByText('Tu entrenador te la asignará cuando esté lista.')).toBeInTheDocument();
  });
});
