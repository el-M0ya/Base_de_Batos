import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithQueryClient, screen, within } from '../../../test/test-utils';
import { adjustmentApiMock, resetAdjustmentApiMock } from '../api/adjustmentApi.mock';
import { ClientAdjustmentsView } from './ClientAdjustmentsView';

// Real hooks against the in-memory API (VITE_API_MODE is not "real" in tests).
const CLIENT = 'user-client@forjafit.demo';

beforeEach(() => {
  resetAdjustmentApiMock();
});

describe('ClientAdjustmentsView', () => {
  it('lists the client requests with their status and a summary', async () => {
    renderWithQueryClient(<ClientAdjustmentsView clientId={CLIENT} />);

    const list = await screen.findByRole('list', { name: 'Historial de solicitudes de ajuste' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(3);
    expect(within(list).getByText('Pendiente')).toBeInTheDocument();
    expect(within(list).getAllByText('Resuelta')).toHaveLength(2);
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Resumen de solicitudes')).toHaveTextContent('Total3');
  });

  it('opens the reason and the result of a resolved request', async () => {
    const { user } = renderWithQueryClient(<ClientAdjustmentsView clientId={CLIENT} />);

    await user.click(
      await screen.findByRole('button', { name: 'Ver detalle de Fuerza máxima · fase 2' }),
    );

    const dialog = screen.getByRole('dialog', { name: 'Detalle de la solicitud' });
    expect(
      within(dialog).getByText('Sobrecarga en la espalda baja durante el peso muerto.'),
    ).toBeInTheDocument();
    expect(within(dialog).getByText('Fuerza máxima · fase 2 (ajustada)')).toBeInTheDocument();
    expect(within(dialog).getByText('Marcos García')).toBeInTheDocument();
  });

  it('creates a request and confirms who will handle it', async () => {
    const { user } = renderWithQueryClient(<ClientAdjustmentsView clientId={CLIENT} />);

    await user.click(await screen.findByRole('button', { name: 'Solicitar ajuste' }));
    const dialog = await screen.findByRole('dialog', { name: 'Solicitar ajuste de rutina' });
    await user.selectOptions(await within(dialog).findByLabelText('Rutina asignada'), 'routine-4');
    await user.selectOptions(
      within(dialog).getByLabelText('Entrenador'),
      'user-chief@forjafit.demo',
    );
    await user.type(within(dialog).getByLabelText('Motivo del ajuste'), 'Me duele la rodilla');
    await user.click(within(dialog).getByRole('button', { name: 'Enviar solicitud' }));

    expect(
      await screen.findByText('Solicitud enviada. Ana Lorente la revisará pronto.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    const list = screen.getByRole('list', { name: 'Historial de solicitudes de ajuste' });
    expect(await within(list).findAllByRole('listitem')).toHaveLength(4);
  });

  it('warns about the routine that already has an open request (R12)', async () => {
    const { user } = renderWithQueryClient(<ClientAdjustmentsView clientId={CLIENT} />);

    await user.click(await screen.findByRole('button', { name: 'Solicitar ajuste' }));
    const dialog = await screen.findByRole('dialog');
    await user.selectOptions(await within(dialog).findByLabelText('Rutina asignada'), 'routine-1');

    expect(
      within(dialog).getByText(/Esta rutina ya tiene una solicitud abierta/),
    ).toBeInTheDocument();
  });

  it('shows an empty state and explains when there are no assigned routines', async () => {
    const { user } = renderWithQueryClient(<ClientAdjustmentsView clientId="client-new" />);

    expect(await screen.findByText('Aún no has solicitado ajustes')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Solicitar ajuste' }));
    expect(await screen.findByText(/^No tienes rutinas asignadas/)).toBeInTheDocument();
  });

  it('shows an error and recovers when the client retries', async () => {
    vi.spyOn(adjustmentApiMock, 'listForClient').mockRejectedValueOnce(new Error('down'));
    const { user } = renderWithQueryClient(<ClientAdjustmentsView clientId={CLIENT} />);

    expect(
      await screen.findByText('No se pudieron cargar las solicitudes de ajuste.'),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(
      await screen.findByRole('list', { name: 'Historial de solicitudes de ajuste' }),
    ).toBeInTheDocument();
  });

  it('closes the dialogs and dismisses the confirmation', async () => {
    const { user } = renderWithQueryClient(<ClientAdjustmentsView clientId={CLIENT} />);

    await user.click(
      await screen.findByRole('button', { name: 'Ver detalle de Hipertrofia tren superior' }),
    );
    await user.click(screen.getByRole('button', { name: 'Cerrar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Solicitar ajuste' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(await within(dialog).findByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Solicitar ajuste' }));
    const form = await screen.findByRole('dialog');
    await user.selectOptions(await within(form).findByLabelText('Rutina asignada'), 'routine-5');
    await user.selectOptions(within(form).getByLabelText('Entrenador'), 'user-chief@forjafit.demo');
    await user.type(within(form).getByLabelText('Motivo del ajuste'), 'Más volumen');
    await user.click(within(form).getByRole('button', { name: 'Enviar solicitud' }));
    await screen.findByText(/^Solicitud enviada/);
    await user.click(screen.getByRole('button', { name: 'Descartar' }));

    expect(screen.queryByText(/^Solicitud enviada/)).not.toBeInTheDocument();
  });
});
