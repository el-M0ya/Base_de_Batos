import { afterEach, describe, expect, it } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { renderWithQueryClient, screen } from '../../../test/test-utils';
import { resetAdjustmentApiMock } from '../api/adjustmentApi.mock';
import { LatestAdjustmentCard } from './LatestAdjustmentCard';

// Demo client of the in-memory API: three requests, the latest one pending.
const DEMO_CLIENT_ID = 'user-client@forjafit.demo';

function renderCard(clientId: string) {
  return renderWithQueryClient(
    <MemoryRouter>
      <LatestAdjustmentCard clientId={clientId} />
    </MemoryRouter>,
  );
}

afterEach(() => {
  resetAdjustmentApiMock();
});

describe('LatestAdjustmentCard', () => {
  it('muestra la solicitud más reciente con su estado y quién la atiende', async () => {
    renderCard(DEMO_CLIENT_ID);

    expect(await screen.findByText('Hipertrofia tren superior')).toBeInTheDocument();
    expect(screen.getByText('Pendiente')).toBeInTheDocument();
    expect(screen.getByText(/^Enviada el /)).toBeInTheDocument();
    expect(screen.getByText('Atendida por Marcos García')).toBeInTheDocument();
    expect(screen.queryByText('Fuerza máxima · fase 2')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver mis ajustes' })).toHaveAttribute(
      'href',
      '/adjustments',
    );
  });

  it('sin solicitudes invita a pedir un ajuste', async () => {
    renderCard('client-without-requests');

    expect(await screen.findByText('No has solicitado ajustes.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Solicitar un ajuste' })).toHaveAttribute(
      'href',
      '/adjustments',
    );
  });
});
