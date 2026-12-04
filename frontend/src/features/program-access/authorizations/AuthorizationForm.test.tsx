import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../../shared/api/apiError';
import { fireEvent, renderWithProviders, screen } from '../../../test/test-utils';
import { todayIsoDate } from '../api/dates';
import type { ProgramAccessOptions, TrainerAuthorization } from '../api/types';
import { AuthorizationForm } from './AuthorizationForm';

const options: ProgramAccessOptions = {
  trainers: [{ id: '2', name: 'Marcos García', email: 'marcos@x.demo' }],
  clients: [],
  programs: [{ id: '10', name: 'Fuerza', objective: 'Ganar fuerza' }],
};

const existing: TrainerAuthorization = {
  trainerId: '2',
  trainerName: 'Marcos García',
  programId: '10',
  programName: 'Fuerza',
  scope: 'generate',
  startDate: '2026-09-01',
  endDate: '2027-08-31',
};

/** Renders the form with spies for its callbacks. */
function renderForm(initialValue?: TrainerAuthorization) {
  const onSubmit = vi.fn().mockResolvedValue(undefined);
  const rendered = renderWithProviders(
    <AuthorizationForm
      options={options}
      initialValue={initialValue}
      onSubmit={onSubmit}
      onCancel={vi.fn()}
    />,
  );
  return { ...rendered, onSubmit };
}

describe('AuthorizationForm', () => {
  it('requires a trainer, a program and at least one permission', async () => {
    const { user, onSubmit } = renderForm();

    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(screen.getByText('Elige un entrenador.')).toBeInTheDocument();
    expect(screen.getByText('Elige un programa.')).toBeInTheDocument();
    expect(screen.getByText('Elige al menos un permiso.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('rejects an end date before the start date', async () => {
    const { user, onSubmit } = renderForm(existing);

    fireEvent.change(screen.getByLabelText('Fecha de fin'), { target: { value: '2026-08-31' } });
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(
      screen.getByText('La fecha de fin no puede ser anterior a la fecha de inicio.'),
    ).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('sends both permissions, today as start and no end date by default', async () => {
    const { user, onSubmit } = renderForm();

    await user.selectOptions(screen.getByLabelText('Entrenador'), '2');
    await user.selectOptions(screen.getByLabelText('Programa'), '10');
    await user.click(screen.getByRole('checkbox', { name: 'Generar' }));
    await user.click(screen.getByRole('checkbox', { name: 'Validar' }));
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(onSubmit).toHaveBeenCalledWith({
      trainerId: '2',
      programId: '10',
      scope: 'both',
      startDate: todayIsoDate(),
      endDate: null,
    });
  });

  it('keeps the trainer and program fixed when editing', async () => {
    const { user, onSubmit } = renderForm(existing);

    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    expect(screen.getByText('Marcos García')).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Generar' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Validar' })).not.toBeChecked();

    fireEvent.change(screen.getByLabelText('Fecha de fin'), { target: { value: '' } });
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(onSubmit).toHaveBeenCalledWith({
      trainerId: '2',
      programId: '10',
      scope: 'generate',
      startDate: '2026-09-01',
      endDate: null,
    });
  });

  it('shows the server error for the action', async () => {
    const { user, onSubmit } = renderForm(existing);
    onSubmit.mockRejectedValueOnce(new ApiError(404, 'Authorization not found'));

    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(
      await screen.findByText('Esta autorización ya no existe. Recarga la página.'),
    ).toBeInTheDocument();
  });
});
