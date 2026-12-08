import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../../shared/api/apiError';
import { renderWithProviders, screen } from '../../../test/test-utils';
import { AdjustmentRequestForm } from './AdjustmentRequestForm';
import type { AdjustmentRequestOptions } from '../api/types';

const options: AdjustmentRequestOptions = {
  routines: [
    { id: 'routine-1', name: 'Hipertrofia tren superior' },
    { id: 'routine-4', name: 'Fuerza máxima (ajustada)' },
  ],
  trainers: [
    { id: 'trainer-1', name: 'Marcos García' },
    { id: 'trainer-2', name: 'Ana Lorente' },
  ],
};

/** Renders the form; `routine-1` already has an open request. */
function renderForm(onSubmit = vi.fn().mockResolvedValue(undefined)) {
  const view = renderWithProviders(
    <AdjustmentRequestForm
      options={options}
      openRoutineIds={new Set(['routine-1'])}
      onSubmit={onSubmit}
      onCancel={vi.fn()}
    />,
  );
  return { ...view, onSubmit };
}

describe('AdjustmentRequestForm', () => {
  it('asks for the routine, the trainer and the reason before submitting', async () => {
    const { user, onSubmit } = renderForm();

    await user.click(screen.getByRole('button', { name: 'Enviar solicitud' }));

    expect(screen.getByText('Selecciona la rutina que quieres ajustar.')).toBeInTheDocument();
    expect(
      screen.getByText('Selecciona el entrenador que atenderá tu solicitud.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Describe el motivo del ajuste.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('warns as soon as a routine with an open request is selected (R12)', async () => {
    const { user } = renderForm();

    await user.selectOptions(screen.getByLabelText('Rutina asignada'), 'routine-1');

    expect(screen.getByText(/Esta rutina ya tiene una solicitud abierta/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Enviar solicitud' })).toBeDisabled();
  });

  it('explains that only the chosen trainer will resolve the request', () => {
    renderForm();

    expect(
      screen.getByText('Solo este entrenador podrá resolver la solicitud.'),
    ).toBeInTheDocument();
  });

  it('sends the selected routine, trainer and trimmed reason', async () => {
    const { user, onSubmit } = renderForm();

    await user.selectOptions(screen.getByLabelText('Rutina asignada'), 'routine-4');
    await user.selectOptions(screen.getByLabelText('Entrenador'), 'trainer-2');
    await user.type(screen.getByLabelText('Motivo del ajuste'), '  Me duele la rodilla  ');
    await user.click(screen.getByRole('button', { name: 'Enviar solicitud' }));

    expect(onSubmit).toHaveBeenCalledWith({
      routineId: 'routine-4',
      trainerId: 'trainer-2',
      reason: 'Me duele la rodilla',
    });
  });

  it('reports an open request detected by the server (R12)', async () => {
    const { user } = renderForm(
      vi.fn().mockRejectedValue(new ApiError(409, 'Pending', 'PENDING_REQUEST_EXISTS')),
    );

    await user.selectOptions(screen.getByLabelText('Rutina asignada'), 'routine-4');
    await user.selectOptions(screen.getByLabelText('Entrenador'), 'trainer-1');
    await user.type(screen.getByLabelText('Motivo del ajuste'), 'Motivo');
    await user.click(screen.getByRole('button', { name: 'Enviar solicitud' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Ya tienes una solicitud abierta para esta rutina.',
    );
  });
});
