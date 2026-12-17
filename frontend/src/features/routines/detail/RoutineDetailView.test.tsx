import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type { Exercise } from '../../../shared/types/exercise';
import type { MuscleGroup } from '../../../shared/types/muscleGroup';
import type { Routine, RoutineValidation } from '../../../shared/types/routine';
import { RoutineDetailView, type RoutineDetailViewProps } from './RoutineDetailView';

const routine: Routine = {
  id: 41,
  name: 'Rutina demo 41',
  idWorkoutProgram: 12,
  idTrainerCreator: 7,
  creationDate: '2026-03-01',
  status: 'APPROVED',
  parameters: {
    totalExercises: 3,
    intensityLevel: 'HIGH',
    cardioRatio: 25,
    strengthRatio: 50,
    flexibilityRatio: 25,
    coveredMuscleGroupIds: [3, 4],
  },
  composition: [
    { idExercise: 2, executionOrder: 2, sets: 2, repetitions: 10, restSeconds: 60 },
    { idExercise: 1, executionOrder: 1, sets: 3, repetitions: 8, restSeconds: 45 },
    { idExercise: 98, executionOrder: 3, sets: 1, repetitions: 12, restSeconds: 30 },
  ],
  structure: { blocks: [] },
};

const exercises: Exercise[] = [
  {
    id: '1',
    name: 'Press de banca',
    exerciseType: 'fuerza',
    muscleGroupId: '3',
    muscleGroupName: 'Pecho',
    trainerId: '7',
  },
  {
    id: '2',
    name: 'Sentadilla',
    exerciseType: 'fuerza',
    muscleGroupId: '4',
    muscleGroupName: 'Piernas',
    trainerId: '7',
  },
];

const muscleGroups: MuscleGroup[] = [
  { id: '3', name: 'Pecho', description: '' },
  { id: '4', name: 'Piernas', description: '' },
];

const validations: RoutineValidation[] = [
  {
    id: 2,
    idRoutine: 41,
    idReviewer: 20,
    decision: 'APPROVED',
    validationDate: '2026-03-03',
  },
  {
    id: 1,
    idRoutine: 41,
    idReviewer: 21,
    decision: 'REJECTED',
    validationDate: '2026-03-02',
    observations: 'Aumenta el descanso.',
  },
];

function renderDetail(overrides: Partial<RoutineDetailViewProps> = {}) {
  const props: RoutineDetailViewProps = {
    routine,
    programName: 'Fuerza general',
    accountNames: new Map([
      [7, 'Laura Pérez'],
      [20, 'Andrés Rivero'],
    ]),
    exercises,
    muscleGroups,
    validations,
    state: 'ready',
    onRetry: vi.fn(),
    ...overrides,
  };
  return render(
    <MemoryRouter>
      <RoutineDetailView {...props} />
    </MemoryRouter>,
  );
}

describe('RoutineDetailView', () => {
  it('shows the header with program, status, creator and date', () => {
    renderDetail();

    expect(screen.getByRole('heading', { level: 1, name: 'Rutina demo 41' })).toBeInTheDocument();
    expect(screen.getByText('Fuerza general')).toBeInTheDocument();
    expect(screen.getAllByText('Aprobada').length).toBeGreaterThan(0);
    expect(screen.getByText('Creada por Laura Pérez')).toBeInTheDocument();
    expect(screen.getByText('1 mar 2026')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver a rutinas' })).toHaveAttribute(
      'href',
      '/routines',
    );
  });

  it('falls back to id references without program or account names', () => {
    renderDetail({ programName: undefined, accountNames: new Map() });

    expect(screen.getByText('Programa #12')).toBeInTheDocument();
    expect(screen.getByText('Creada por Entrenador #7')).toBeInTheDocument();
    expect(screen.getByText('por Revisor #20 · 3 mar 2026')).toBeInTheDocument();
  });

  it('shows the key numbers with the colored intensity label', () => {
    renderDetail();

    const summary = within(screen.getByLabelText('Resumen de la rutina'));
    expect(summary.getByText('Ejercicios').nextSibling).toHaveTextContent('3');
    expect(summary.getByText('Alto')).toHaveClass('high');
    expect(summary.getByText('Grupos musculares').nextSibling).toHaveTextContent('2');
  });

  it('shows the training type split and the covered muscle groups', () => {
    renderDetail();

    const mix = within(screen.getByRole('list', { name: 'Reparto por tipo de ejercicio' }));
    expect(mix.getByText('Fuerza').nextSibling).toHaveTextContent('50 %');
    expect(mix.getByText('Cardio').nextSibling).toHaveTextContent('25 %');
    const groups = within(screen.getByRole('region', { name: 'Grupos musculares' }));
    expect(groups.getByText('Pecho')).toBeInTheDocument();
    expect(groups.getByText('Piernas')).toBeInTheDocument();
  });

  it('shows the plan in execution order with catalog names and an id fallback', () => {
    renderDetail();

    const plan = within(screen.getByRole('region', { name: 'Plan de entrenamiento' }));
    const steps = plan.getAllByRole('article');
    expect(steps.map((step) => step.querySelector('p')?.textContent)).toEqual([
      'Press de banca',
      'Sentadilla',
      'Ejercicio #98',
    ]);
    expect(within(steps[0] as HTMLElement).getByText('3 series × 8 repeticiones')).toBeVisible();
    expect(within(steps[0] as HTMLElement).getByText('45 s de descanso')).toBeVisible();
  });

  it('uses identifiers when exercise or muscle-group names are unavailable', () => {
    renderDetail({ exercises: [], muscleGroups: [] });

    expect(screen.getByText('Ejercicio #1')).toBeInTheDocument();
    expect(screen.getByText('Grupo muscular #3')).toBeInTheDocument();
  });

  it('shows the reviews oldest first with reviewer names and observations', () => {
    renderDetail();

    const history = within(screen.getByRole('region', { name: 'Historial de revisiones' }));
    const items = history.getAllByRole('listitem');
    expect(items[0]).toHaveTextContent('Rechazada');
    expect(items[0]).toHaveTextContent('Aumenta el descanso.');
    expect(items[1]).toHaveTextContent('por Andrés Rivero · 3 mar 2026');
  });

  it('links to the routine it replaces and the one replacing it', () => {
    renderDetail({ routine: { ...routine, idRoutineOrigin: 30, idSuccessorRoutine: 52 } });

    expect(screen.getByRole('link', { name: 'Sustituye a la rutina #30' })).toHaveAttribute(
      'href',
      '/routines/30',
    );
    expect(screen.getByRole('link', { name: 'Sustituida por la rutina #52' })).toHaveAttribute(
      'href',
      '/routines/52',
    );
  });

  it('explains an empty plan and a routine without reviews', () => {
    renderDetail({ routine: { ...routine, composition: [] }, validations: [] });

    expect(screen.getByText('No hay ejercicios en la composición')).toBeInTheDocument();
    expect(screen.getByText('Esta rutina todavía no tiene revisiones.')).toBeInTheDocument();
  });

  it('shows shared loading and error states', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    const { unmount } = renderDetail({ state: 'loading', routine: undefined });
    expect(screen.getByRole('status')).toHaveTextContent('Cargando rutina');
    unmount();

    renderDetail({ state: 'error', routine: undefined, onRetry });
    expect(screen.getByRole('alert')).toHaveTextContent('No se pudieron cargar los datos');
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('offers "Enviar a revisión" for a draft and confirms it once sent', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const submit = {
      kind: 'submit' as const,
      onSubmit,
      isSubmitting: false,
      isSubmitted: false,
      error: undefined,
    };
    const { rerender } = renderDetail({ routine: { ...routine, status: 'DRAFT' }, submit });

    await user.click(screen.getByRole('button', { name: 'Enviar a revisión' }));
    expect(onSubmit).toHaveBeenCalledOnce();

    rerender(
      <MemoryRouter>
        <RoutineDetailView
          routine={routine}
          programName="Fuerza general"
          accountNames={new Map()}
          exercises={exercises}
          muscleGroups={muscleGroups}
          state="ready"
          onRetry={vi.fn()}
          submit={{ ...submit, isSubmitted: true }}
        />
      </MemoryRouter>,
    );
    expect(screen.queryByRole('button', { name: 'Enviar a revisión' })).not.toBeInTheDocument();
    expect(screen.getByText(/^Rutina enviada a revisión/)).toBeInTheDocument();
  });

  it('offers no submission without the action', () => {
    renderDetail();

    expect(screen.queryByRole('button', { name: 'Enviar a revisión' })).not.toBeInTheDocument();
  });

  it('offers "Reenviar a revisión" for a rejected routine and confirms it once sent', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    renderDetail({
      routine: { ...routine, status: 'REJECTED' },
      submit: {
        kind: 'resubmit',
        onSubmit,
        isSubmitting: false,
        isSubmitted: false,
        error: undefined,
      },
    });

    expect(screen.getByText(/^Revisa las observaciones/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Reenviar a revisión' }));
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it('confirms a resubmission', () => {
    renderDetail({
      submit: {
        kind: 'resubmit',
        onSubmit: vi.fn(),
        isSubmitting: false,
        isSubmitted: true,
        error: undefined,
      },
    });

    expect(screen.getByText(/^Rutina reenviada a revisión/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reenviar a revisión' })).not.toBeInTheDocument();
  });
});
