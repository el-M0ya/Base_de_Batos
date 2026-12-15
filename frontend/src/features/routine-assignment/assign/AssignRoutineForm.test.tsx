import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../../shared/api/apiError';
import { renderWithProviders, screen } from '../../../test/test-utils';
import { todayIsoDate } from '../../../shared/utils/isoDate';
import type { AssignableRoutine } from '../api/types';
import { AssignRoutineForm, type AssignRoutineFormProps } from './AssignRoutineForm';

const client = { id: '5', name: 'Rodrigo Ramos', email: 'rodrigo@x.demo' };
const programs = [
  { id: '11', name: 'Fuerza' },
  { id: '10', name: 'Movilidad' },
];

const strength: AssignableRoutine = {
  id: '1001',
  name: 'Rutina demo 1001',
  programId: '11',
  programName: 'Fuerza',
  creatorName: 'Marcos García',
  creationDate: '2026-11-25',
  status: 'APPROVED',
  totalExercises: 8,
  intensity: 'MEDIUM',
  distribution: { strength: 50, cardio: 30, flexibility: 20 },
};

const mobility: AssignableRoutine = {
  ...strength,
  id: '1004',
  name: 'Rutina demo 1004',
  programId: '10',
  programName: 'Movilidad',
  creatorName: 'Ana Lorente',
  status: 'PENDING_REVIEW',
  intensity: 'LOW',
  distribution: { strength: 20, cardio: 15, flexibility: 65 },
};

/** Renders the form for Rodrigo, enrolled only in Fuerza unless told otherwise. */
function renderForm(props: Partial<AssignRoutineFormProps> = {}) {
  const onSubmit = vi.fn<AssignRoutineFormProps['onSubmit']>().mockResolvedValue(undefined);
  const result = renderWithProviders(
    <AssignRoutineForm
      client={client}
      programs={programs}
      routines={[strength, mobility]}
      enrolledProgramIds={new Set(['11'])}
      onSubmit={onSubmit}
      onCancel={vi.fn()}
      {...props}
    />,
  );
  return { onSubmit, ...result };
}

describe('AssignRoutineForm: reviewing the routine', () => {
  it('shows the client read-only and every routine by id, program and date', () => {
    renderForm();

    expect(screen.getByText('Rodrigo Ramos · rodrigo@x.demo')).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /^Rutina demo 1001 · Fuerza/ })).toBeInTheDocument();
    expect(
      screen.getByRole('option', { name: /^Rutina demo 1004 · Movilidad/ }),
    ).toBeInTheDocument();
  });

  it('shows the details and the enrollment once a routine is picked', async () => {
    const { user } = renderForm();
    expect(screen.queryByRole('region', { name: 'Detalle de la rutina' })).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Rutina'), '1001');

    const details = screen.getByRole('region', { name: 'Detalle de la rutina' });
    expect(details).toHaveTextContent('Aprobada');
    expect(details).toHaveTextContent('Marcos García');
    expect(details).toHaveTextContent('Media');
    expect(details).toHaveTextContent('Fuerza 50 % · Cardio 30 % · Flexibilidad 20 %');
    expect(screen.getByRole('status')).toHaveTextContent('Inscripción activa en Fuerza.');
  });

  it('warns, without blocking, when the client is not in the routine program', async () => {
    const { user, onSubmit } = renderForm();

    await user.selectOptions(screen.getByLabelText('Rutina'), '1004');

    expect(screen.getByRole('status')).toHaveTextContent(
      'Sin inscripción en Movilidad: el servidor rechazará esta asignación.',
    );
    expect(screen.getByRole('region', { name: 'Detalle de la rutina' })).toHaveTextContent(
      'Flexibilidad 65 % · Fuerza 20 % · Cardio 15 %',
    );
    await user.click(screen.getByRole('button', { name: 'Asignar' }));
    expect(onSubmit).toHaveBeenCalled();
  });

  it('says the enrollment could not be checked when the programs failed', async () => {
    const { user } = renderForm({ enrolledProgramIds: undefined });

    await user.selectOptions(screen.getByLabelText('Rutina'), '1001');

    expect(screen.getByRole('status')).toHaveTextContent(/No se pudo comprobar la inscripción/);
  });

  it('filters by program and drops a routine the filter hides', async () => {
    const { user } = renderForm();
    await user.selectOptions(screen.getByLabelText('Rutina'), '1001');

    await user.selectOptions(screen.getByLabelText('Programa'), '10');

    expect(screen.getByLabelText('Rutina')).toHaveValue('');
    expect(screen.queryByRole('option', { name: /Rutina demo 1001/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Detalle de la rutina' })).not.toBeInTheDocument();
  });
});

describe('AssignRoutineForm: sending', () => {
  it('sends the client, routine and dates, starting today by default', async () => {
    const { user, onSubmit } = renderForm();

    await user.selectOptions(screen.getByLabelText('Rutina'), '1001');
    await user.click(screen.getByRole('button', { name: 'Asignar' }));

    expect(onSubmit).toHaveBeenCalledWith({
      clientId: '5',
      routineId: '1001',
      startDate: todayIsoDate(),
      endDate: null,
    });
  });

  it('asks for a routine and checks the end date before sending', async () => {
    const { user, onSubmit } = renderForm();

    await user.type(screen.getByLabelText('Fecha de fin (opcional)'), '2020-01-01');
    await user.click(screen.getByRole('button', { name: 'Asignar' }));

    expect(screen.getByText('Elige una rutina.')).toBeInTheDocument();
    expect(
      screen.getByText('La fecha de fin no puede ser anterior a la fecha de asignación.'),
    ).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("shows the server's answer at the top and clears it when the routine changes", async () => {
    const { user } = renderForm({
      onSubmit: vi.fn().mockRejectedValue(new ApiError(409, 'x', 'DUPLICATE_RESOURCE')),
    });
    await user.selectOptions(screen.getByLabelText('Rutina'), '1001');

    await user.click(screen.getByRole('button', { name: 'Asignar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /Esta rutina ya se asignó a este cliente/,
    );
    await user.selectOptions(screen.getByLabelText('Rutina'), '1004');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
