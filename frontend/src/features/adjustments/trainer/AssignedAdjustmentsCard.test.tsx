import { afterEach, describe, expect, it } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { renderWithQueryClient, screen, within } from '../../../test/test-utils';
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

  it('lista las solicitudes abiertas con el cliente y su estado', async () => {
    renderCard(DEMO_TRAINER_ID);

    const list = await screen.findByRole('list', { name: 'Solicitudes abiertas más antiguas' });
    const rows = within(list).getAllByRole('link');
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveAttribute('href', '/assigned-adjustments');
  });

  it('sin solicitudes abiertas muestra el mensaje vacío', async () => {
    renderCard('trainer-without-requests');

    expect(await screen.findByText('No tienes ajustes pendientes.')).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });
});
