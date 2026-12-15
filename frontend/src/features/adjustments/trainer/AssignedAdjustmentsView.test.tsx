import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../../shared/api/apiError';
import { renderWithQueryClient, screen, within } from '../../../test/test-utils';
import { adjustmentApiMock, resetAdjustmentApiMock } from '../api/adjustmentApi.mock';
import { AssignedAdjustmentsView } from './AssignedAdjustmentsView';

// Real hooks against the in-memory API (VITE_API_MODE is not "real" in tests).
const MARCOS = 'user-trainer@forjafit.demo';
const ANA = 'user-chief@forjafit.demo';

beforeEach(() => {
  resetAdjustmentApiMock();
});

describe('AssignedAdjustmentsView', () => {
  it('shows only the requests addressed to the trainer (RF-34)', async () => {
    renderWithQueryClient(<AssignedAdjustmentsView trainerId={ANA} />);

    const list = await screen.findByRole('list', { name: 'Solicitudes asignadas' });
    expect(within(list).getByText('Solicitada por Elena Valdés')).toBeInTheDocument();
    expect(within(list).queryByText(/Carlos Mendieta/)).not.toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('offers «Resolver» only for open requests and «Ver detalle» for the rest', async () => {
    renderWithQueryClient(<AssignedAdjustmentsView trainerId={MARCOS} />);

    const list = await screen.findByRole('list', { name: 'Solicitudes asignadas' });
    expect(within(list).getAllByRole('button', { name: /^Resolver/ })).toHaveLength(2);
    expect(within(list).getAllByRole('button', { name: /^Ver detalle/ })).toHaveLength(1);
  });

  it('resolves a request with the edited composition', async () => {
    const { user } = renderWithQueryClient(<AssignedAdjustmentsView trainerId={MARCOS} />);

    await user.click(
      await screen.findByRole('button', { name: 'Resolver la solicitud de Rodrigo Ramos' }),
    );
    const dialog = await screen.findByRole('dialog', { name: 'Resolver solicitud' });
    expect(
      within(dialog).getByText(
        'Siento dolor en el hombro izquierdo al hacer fondos y press inclinado.',
      ),
    ).toBeInTheDocument();

    await user.click(
      await within(dialog).findByRole('button', { name: 'Quitar Fondos en paralelas' }),
    );
    await user.type(within(dialog).getByLabelText('Descripción del ajuste'), 'Sin fondos');
    await user.click(within(dialog).getByRole('button', { name: 'Registrar ajuste' }));

    expect(
      await screen.findByText(
        'Ajuste registrado. El cliente ya tiene asignada la rutina ajustada.',
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    // The resolved request now offers its detail instead of «Resolver».
    expect(await screen.findAllByRole('button', { name: /^Resolver la solicitud/ })).toHaveLength(
      1,
    );
  });

  it('shows the server message when the trainer is not the selected one', async () => {
    // E.g. the request was reassigned after the list loaded: the API answers 403.
    vi.spyOn(adjustmentApiMock, 'resolve').mockRejectedValue(
      new ApiError(403, 'Forbidden', 'TRAINER_MISMATCH'),
    );
    const { user } = renderWithQueryClient(<AssignedAdjustmentsView trainerId={MARCOS} />);

    await user.click(
      await screen.findByRole('button', { name: 'Resolver la solicitud de Carlos Mendieta' }),
    );
    const dialog = await screen.findByRole('dialog');
    await user.type(await within(dialog).findByLabelText('Descripción del ajuste'), 'Ajuste');
    await user.click(within(dialog).getByRole('button', { name: 'Registrar ajuste' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Solo el entrenador elegido por el cliente puede resolver esta solicitud.',
    );
  });

  it('explains when the original composition cannot load', async () => {
    vi.spyOn(adjustmentApiMock, 'getOriginalComposition').mockRejectedValue(new Error('down'));
    const { user } = renderWithQueryClient(<AssignedAdjustmentsView trainerId={MARCOS} />);

    await user.click(
      await screen.findByRole('button', { name: 'Resolver la solicitud de Carlos Mendieta' }),
    );

    expect(
      await screen.findByText('No se pudo cargar la composición de la rutina original.'),
    ).toBeInTheDocument();
  });

  it('shows an empty state when no client chose the trainer', async () => {
    renderWithQueryClient(<AssignedAdjustmentsView trainerId="trainer-new" />);

    expect(await screen.findByText('No tienes solicitudes asignadas')).toBeInTheDocument();
  });

  it('shows an error and recovers when the trainer retries', async () => {
    vi.spyOn(adjustmentApiMock, 'listForTrainer').mockRejectedValueOnce(new Error('down'));
    const { user } = renderWithQueryClient(<AssignedAdjustmentsView trainerId={MARCOS} />);

    await user.click(await screen.findByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByRole('list', { name: 'Solicitudes asignadas' })).toBeInTheDocument();
  });

  it('closes the dialogs and dismisses the confirmation', async () => {
    const { user } = renderWithQueryClient(<AssignedAdjustmentsView trainerId={MARCOS} />);

    await user.click(await screen.findByRole('button', { name: 'Ver detalle de Rodrigo Ramos' }));
    await user.click(screen.getByRole('button', { name: 'Cerrar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: 'Resolver la solicitud de Carlos Mendieta' }),
    );
    const dialog = await screen.findByRole('dialog');
    await user.click(await within(dialog).findByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: 'Resolver la solicitud de Carlos Mendieta' }),
    );
    const form = await screen.findByRole('dialog');
    await user.type(await within(form).findByLabelText('Descripción del ajuste'), 'Más corto');
    await user.click(within(form).getByRole('button', { name: 'Registrar ajuste' }));
    await screen.findByText(/^Ajuste registrado/);
    await user.click(screen.getByRole('button', { name: 'Descartar' }));

    expect(screen.queryByText(/^Ajuste registrado/)).not.toBeInTheDocument();
  });
});
