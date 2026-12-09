import { describe, expect, it, vi } from 'vitest';
import { buildAdjustmentRequest, buildResolvedRequest } from '../../../test/fixtures/adjustments';
import { renderWithProviders, screen, within } from '../../../test/test-utils';
import { AdjustmentRequestTable } from './AdjustmentRequestTable';

/** Column headers without the sort indicators. */
function headers(): string[] {
  return screen
    .getAllByRole('columnheader')
    .map((header) => (header.textContent ?? '').replace(/[↑↕]/g, ''));
}

describe('AdjustmentRequestTable', () => {
  it('shows the client only the routine, trainer, status, date and detail action', async () => {
    const onView = vi.fn();
    const request = buildResolvedRequest();
    const { user } = renderWithProviders(
      <AdjustmentRequestTable
        requests={[request]}
        ariaLabel="Solicitudes"
        perspective="client"
        onView={onView}
      />,
    );

    expect(headers()).toEqual(['Rutina', 'Entrenador', 'Estado', 'Fecha', 'Acciones']);
    expect(screen.queryByText(request.reason)).not.toBeInTheDocument();
    expect(screen.getByText('28 nov 2026')).toHaveClass('date');

    await user.click(
      screen.getByRole('button', { name: 'Ver detalle de Hipertrofia tren superior' }),
    );
    expect(onView).toHaveBeenCalledWith(request);
  });

  it('shows the trainer the client first and offers «Resolver» only where allowed', async () => {
    const onResolve = vi.fn();
    const onView = vi.fn();
    const open = buildAdjustmentRequest({ id: 'open', clientName: 'Carlos Mendieta' });
    const otherTrainer = buildAdjustmentRequest({ id: 'other', clientName: 'Elena Valdés' });
    const { user } = renderWithProviders(
      <AdjustmentRequestTable
        requests={[open, otherTrainer]}
        ariaLabel="Asignadas"
        perspective="trainer"
        onView={onView}
        onResolve={onResolve}
        canResolve={(request) => request.id === 'open'}
      />,
    );

    expect(headers()).toEqual(['Cliente', 'Rutina', 'Estado', 'Fecha', 'Acciones']);
    const table = screen.getByRole('table', { name: 'Asignadas' });
    expect(within(table).getAllByRole('button', { name: /^Resolver/ })).toHaveLength(1);

    await user.click(
      screen.getByRole('button', { name: 'Resolver la solicitud de Carlos Mendieta' }),
    );
    await user.click(screen.getByRole('button', { name: 'Ver detalle de Elena Valdés' }));

    expect(onResolve).toHaveBeenCalledWith(open);
    expect(onView).toHaveBeenCalledWith(otherTrainer);
  });
});
