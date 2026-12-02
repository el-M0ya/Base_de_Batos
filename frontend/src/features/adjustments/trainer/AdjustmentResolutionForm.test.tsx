import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../../shared/api/apiError';
import { renderWithProviders, screen, within } from '../../../test/test-utils';
import { AdjustmentResolutionForm } from './AdjustmentResolutionForm';
import type { CompositionEntry } from '../api/types';

const original: CompositionEntry[] = [
  { exerciseId: 'a', exerciseName: 'Press de banca', sets: 4, repetitions: 10, restSeconds: 90 },
  { exerciseId: 'b', exerciseName: 'Fondos', sets: 3, repetitions: 12, restSeconds: 60 },
  { exerciseId: 'c', exerciseName: 'Remo con barra', sets: 4, repetitions: 10, restSeconds: 90 },
];

/** Renders the form preloaded with the original composition. */
function renderForm(onSubmit = vi.fn().mockResolvedValue(undefined)) {
  const view = renderWithProviders(
    <AdjustmentResolutionForm
      originalComposition={original}
      onSubmit={onSubmit}
      onCancel={vi.fn()}
    />,
  );
  return { ...view, onSubmit };
}

describe('AdjustmentResolutionForm', () => {
  it('starts from the original composition', () => {
    renderForm();

    const bench = screen.getByRole('group', { name: '1. Press de banca' });
    expect(within(bench).getByLabelText('Series')).toHaveValue(4);
    expect(within(bench).getByLabelText('Repeticiones')).toHaveValue(10);
    expect(within(bench).getByLabelText('Descanso (s)')).toHaveValue(90);
    expect(screen.getAllByRole('group')).toHaveLength(3);
  });

  it('requires a description and valid values before submitting', async () => {
    const { user, onSubmit } = renderForm();

    const bench = screen.getByRole('group', { name: '1. Press de banca' });
    await user.clear(within(bench).getByLabelText('Series'));
    await user.click(screen.getByRole('button', { name: 'Registrar ajuste' }));

    expect(screen.getByText('Describe el ajuste que realizaste.')).toBeInTheDocument();
    expect(
      within(bench).getByText('Introduce un número entero mayor que cero.'),
    ).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('sends the description and the edited composition in its new order', async () => {
    const { user, onSubmit } = renderForm();

    await user.type(screen.getByLabelText('Descripción del ajuste'), '  Sin fondos  ');
    await user.click(screen.getByRole('button', { name: 'Quitar Fondos' }));
    await user.click(screen.getByRole('button', { name: 'Subir Remo con barra' }));
    const rowing = screen.getByRole('group', { name: '1. Remo con barra' });
    await user.clear(within(rowing).getByLabelText('Descanso (s)'));
    await user.type(within(rowing).getByLabelText('Descanso (s)'), '0');
    await user.click(screen.getByRole('button', { name: 'Registrar ajuste' }));

    expect(onSubmit).toHaveBeenCalledWith({
      description: 'Sin fondos',
      composition: [
        {
          exerciseId: 'c',
          exerciseName: 'Remo con barra',
          sets: 4,
          repetitions: 10,
          restSeconds: 0,
        },
        {
          exerciseId: 'a',
          exerciseName: 'Press de banca',
          sets: 4,
          repetitions: 10,
          restSeconds: 90,
        },
      ],
    });
  });

  it('explains that another trainer cannot resolve the request (RF-34)', async () => {
    const { user } = renderForm(
      vi.fn().mockRejectedValue(new ApiError(403, 'Forbidden', 'TRAINER_MISMATCH')),
    );

    await user.type(screen.getByLabelText('Descripción del ajuste'), 'Ajuste');
    await user.click(screen.getByRole('button', { name: 'Registrar ajuste' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Solo el entrenador elegido por el cliente puede resolver esta solicitud.',
    );
  });
});
