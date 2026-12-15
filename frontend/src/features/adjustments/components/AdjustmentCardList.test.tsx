import { describe, expect, it, vi } from 'vitest';
import { buildAdjustmentRequest, buildResolvedRequest } from '../../../test/fixtures/adjustments';
import { renderWithProviders, screen, within } from '../../../test/test-utils';
import { AdjustmentCardList } from './AdjustmentCardList';

describe('AdjustmentCardList', () => {
  it('shows the client one card per request, newest first, with the trainer and the date', async () => {
    const onView = vi.fn();
    const resolved = buildResolvedRequest();
    const older = buildAdjustmentRequest({
      id: 'older',
      routineName: 'Resistencia general',
      requestDate: '2026-10-02',
      programId: 4,
      programName: 'Acondicionamiento general',
    });
    const { user } = renderWithProviders(
      <AdjustmentCardList
        requests={[older, resolved]}
        label="Solicitudes"
        perspective="client"
        onView={onView}
      />,
    );

    const [newest, oldest] = within(screen.getByRole('list', { name: 'Solicitudes' })).getAllByRole(
      'listitem',
    );
    expect(screen.getByText('2 solicitudes')).toBeInTheDocument();
    expect(newest).toHaveTextContent('Hipertrofia tren superior');
    expect(newest).toHaveTextContent('Entrenador: Marcos García');
    expect(newest).toHaveTextContent('Resuelta');
    expect(newest).toHaveTextContent('Solicitada el 28 nov 2026');
    expect(oldest).toHaveTextContent('Acondicionamiento general');
    expect(oldest).toHaveTextContent('Resistencia general');
    expect(screen.queryByText(resolved.reason)).not.toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Resolver/ })).not.toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: 'Ver detalle de Hipertrofia tren superior' }),
    );
    expect(onView).toHaveBeenCalledWith(resolved);
  });

  it('shows the trainer who asked and offers «Resolver» only where allowed', async () => {
    const onResolve = vi.fn();
    const onView = vi.fn();
    const open = buildAdjustmentRequest({ id: 'open', clientName: 'Carlos Mendieta' });
    const otherTrainer = buildAdjustmentRequest({ id: 'other', clientName: 'Elena Valdés' });
    const { user } = renderWithProviders(
      <AdjustmentCardList
        requests={[open, otherTrainer]}
        label="Asignadas"
        perspective="trainer"
        onView={onView}
        onResolve={onResolve}
        canResolve={(request) => request.id === 'open'}
      />,
    );

    const list = screen.getByRole('list', { name: 'Asignadas' });
    expect(within(list).getByText('Solicitada por Carlos Mendieta')).toBeInTheDocument();
    expect(within(list).getAllByRole('button', { name: /^Resolver/ })).toHaveLength(1);

    await user.click(
      screen.getByRole('button', { name: 'Resolver la solicitud de Carlos Mendieta' }),
    );
    await user.click(screen.getByRole('button', { name: 'Ver detalle de Elena Valdés' }));

    expect(onResolve).toHaveBeenCalledWith(open);
    expect(onView).toHaveBeenCalledWith(otherTrainer);
  });

  it('leaves out the program line when the request has no program', () => {
    renderWithProviders(
      <AdjustmentCardList
        requests={[buildAdjustmentRequest()]}
        label="Solicitudes"
        perspective="client"
        onView={vi.fn()}
      />,
    );

    expect(screen.getByText('1 solicitud')).toBeInTheDocument();
    expect(screen.getByText('Hipertrofia tren superior').previousElementSibling).toBeNull();
  });
});
