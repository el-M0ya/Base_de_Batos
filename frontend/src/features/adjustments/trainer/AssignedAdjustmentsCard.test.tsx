import { afterEach, describe, expect, it } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { renderWithQueryClient, screen } from '../../../test/test-utils';
import { resetAdjustmentApiMock } from '../api/adjustmentApi.mock';
import { AssignedAdjustmentsCard } from './AssignedAdjustmentsCard';

// Demo trainer of the in-memory API: two open requests and one resolved.
const DEMO_TRAINER_ID = 'user-trainer@forjafit.demo';

function renderCard(trainerId: string) {
  return renderWithQueryClient(
    <MemoryRouter>
      <AssignedAdjustmentsCard trainerId={trainerId} />
    </MemoryRouter>,
  );
}

afterEach(() => {
  resetAdjustmentApiMock();
});

describe('AssignedAdjustmentsCard', () => {
  it('cuenta solo las solicitudes abiertas del entrenador y enlaza a su pantalla', async () => {
    renderCard(DEMO_TRAINER_ID);

    expect(await screen.findByText('solicitudes pendientes de resolver')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir a Ajustes asignados' })).toHaveAttribute(
      'href',
      '/assigned-adjustments',
    );
  });

  it('sin solicitudes abiertas muestra el mensaje vacío', async () => {
    renderCard('trainer-without-requests');

    expect(await screen.findByText('No tienes ajustes pendientes.')).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });
});
