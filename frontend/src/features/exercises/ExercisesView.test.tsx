import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { AuthenticatedUser } from '../../shared/types/roles';
import type { Exercise, ExerciseClassificationInput } from '../../shared/types/exercise';
import { ExercisesView } from './ExercisesView';

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  useExercises: vi.fn(),
  useUpdateExercise: vi.fn(),
  useUpdateExerciseClassification: vi.fn(),
  useCreateExercise: vi.fn(),
  useDeleteExercise: vi.fn(),
  exportToPdf: vi.fn(),
}));

vi.mock('../../shared/auth/useAuth', () => ({ useAuth: mocks.useAuth }));
vi.mock('../../shared/hooks/useExercises', () => ({
  useExercises: mocks.useExercises,
  useUpdateExercise: mocks.useUpdateExercise,
  useUpdateExerciseClassification: mocks.useUpdateExerciseClassification,
  useCreateExercise: mocks.useCreateExercise,
  useDeleteExercise: mocks.useDeleteExercise,
}));
vi.mock('../../shared/export/exportToPdf', () => ({ exportToPdf: mocks.exportToPdf }));
// No account names in these tests: the lookup needs a QueryClient.
vi.mock('../../shared/hooks/useAccountNames', () => ({ useAccountNames: () => new Map() }));
vi.mock('./ExerciseCardList', () => ({
  ExerciseCardList: ({
    exercises,
    onReclassify,
  }: {
    exercises: Exercise[];
    onReclassify: (exercise: Exercise) => void;
  }) => (
    <div data-testid="exercise-cards">
      {exercises.map((exercise) => (
        <span key={exercise.id}>
          {exercise.name}
          <button type="button" onClick={() => onReclassify(exercise)}>
            Reclasificar {exercise.name}
          </button>
        </span>
      ))}
    </div>
  ),
}));
vi.mock('./ExerciseForm', () => ({
  ExerciseForm: ({
    backendError,
    onCancel,
    onSubmit,
  }: {
    backendError?: Error | null;
    onCancel: () => void;
    onSubmit: (input: ExerciseClassificationInput) => Promise<void>;
  }) => (
    <div data-testid="exercise-form">
      {backendError !== null && backendError !== undefined && (
        <p role="alert">{backendError.message}</p>
      )}
      <button
        type="button"
        onClick={() =>
          void onSubmit({
            muscleGroupId: '2',
            exerciseType: 'cardio',
          })
        }
      >
        Guardar cambios
      </button>
      <button type="button" onClick={onCancel}>
        Cancelar
      </button>
    </div>
  ),
}));

const exercise: Exercise = {
  id: 'exercise-1',
  name: 'Press de banca',
  description: 'Trabajo de fuerza.',
  exerciseType: 'fuerza',
  muscleGroupId: '1',
  muscleGroupName: 'Pecho',
  trainerId: 'trainer-1',
  registrationDate: '2026-01-15',
};

const trainer = (id: string, role: AuthenticatedUser['role'] = 'trainer'): AuthenticatedUser => ({
  id,
  email: `${id}@example.com`,
  role,
  capabilities: { can_generate: true, can_validate: false },
});

const queryState = {
  data: [exercise],
  isLoading: false,
  error: null,
};

const mutationState = {
  error: null as Error | null,
  isPending: false,
  mutateAsync: vi.fn().mockResolvedValue(exercise),
  reset: vi.fn(),
};

beforeEach(() => {
  queryState.data = [exercise];
  mutationState.error = null;
  mutationState.isPending = false;
  mutationState.mutateAsync.mockClear();
  mocks.exportToPdf.mockReset();
  mocks.exportToPdf.mockResolvedValue(undefined);
});

function renderView(user: AuthenticatedUser | null = trainer('trainer-1')) {
  mocks.useAuth.mockReturnValue({ user });
  mocks.useExercises.mockReturnValue(queryState);
  mocks.useUpdateExercise.mockReturnValue(mutationState);
  mocks.useUpdateExerciseClassification.mockReturnValue(mutationState);
  mocks.useCreateExercise.mockReturnValue(mutationState);
  mocks.useDeleteExercise.mockReturnValue(mutationState);
  return render(<ExercisesView />);
}

describe('ExercisesView', () => {
  it('renders the exercise list', () => {
    renderView();

    expect(screen.getByTestId('exercise-cards')).toHaveTextContent('Press de banca');
  });

  it('shows the "Entrenamiento" label above the title', () => {
    renderView();

    expect(screen.getByText('Entrenamiento')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Ejercicios' })).toBeInTheDocument();
  });

  it('offers "Nuevo ejercicio" to trainers only', () => {
    const trainerView = renderView(trainer('trainer-1'));
    expect(screen.getByRole('button', { name: 'Nuevo ejercicio' })).toBeInTheDocument();

    trainerView.unmount();
    renderView(trainer('admin-1', 'administrator'));
    expect(screen.queryByRole('button', { name: 'Nuevo ejercicio' })).not.toBeInTheDocument();
  });

  it('opens the form only for the creating trainer', async () => {
    const user = userEvent.setup();
    const firstRender = renderView(trainer('trainer-1'));
    await user.click(screen.getByRole('button', { name: 'Reclasificar Press de banca' }));
    expect(screen.getByTestId('exercise-form')).toBeInTheDocument();

    firstRender.unmount();
    renderView(trainer('trainer-2'));
    await user.click(screen.getByRole('button', { name: 'Reclasificar Press de banca' }));
    expect(screen.queryByTestId('exercise-form')).not.toBeInTheDocument();
  });

  it('executes the mutation and closes the form after success', async () => {
    const user = userEvent.setup();
    renderView();
    await user.click(screen.getByRole('button', { name: 'Reclasificar Press de banca' }));
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() =>
      expect(mutationState.mutateAsync).toHaveBeenCalledWith({
        id: 'exercise-1',
        input: {
          muscleGroupId: '2',
          exerciseType: 'cardio',
        },
      }),
    );
    expect(screen.queryByTestId('exercise-form')).not.toBeInTheDocument();
  });

  it('renders updated query data after a successful mutation without a full reload', async () => {
    const user = userEvent.setup();
    const view = renderView();
    await user.click(screen.getByRole('button', { name: 'Reclasificar Press de banca' }));
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    await waitFor(() => expect(mutationState.mutateAsync).toHaveBeenCalled());

    queryState.data = [{ ...exercise, name: 'Press de banca actualizado' }];
    view.rerender(<ExercisesView />);
    expect(screen.getByTestId('exercise-cards')).toHaveTextContent('Press de banca actualizado');
  });

  it('passes backend errors to the form', async () => {
    const user = userEvent.setup();
    mutationState.error = new Error('No tienes permiso para reclasificar este ejercicio.');
    renderView();
    await user.click(screen.getByRole('button', { name: 'Reclasificar Press de banca' }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'No tienes permiso para reclasificar este ejercicio.',
    );
  });

  it('closes the form with the modal close button', async () => {
    const user = userEvent.setup();
    renderView();
    await user.click(screen.getByRole('button', { name: 'Reclasificar Press de banca' }));
    await user.click(screen.getByRole('button', { name: 'Cerrar' }));

    expect(screen.queryByTestId('exercise-form')).not.toBeInTheDocument();
  });

  it('keeps the form open while the update is being saved', async () => {
    const user = userEvent.setup();
    mutationState.isPending = true;
    renderView();
    await user.click(screen.getByRole('button', { name: 'Reclasificar Press de banca' }));
    await user.click(screen.getByRole('button', { name: 'Cerrar' }));

    expect(screen.getByTestId('exercise-form')).toBeInTheDocument();
  });

  it('shows the exercises sorted by name and exports them in that order', async () => {
    const user = userEvent.setup();
    queryState.data = [{ ...exercise, id: 'exercise-2', name: 'Sentadilla' }, exercise];
    renderView();

    expect(screen.getByTestId('exercise-cards')).toHaveTextContent(/Press de banca.*Sentadilla/);
    await user.click(screen.getByRole('button', { name: 'Exportar PDF' }));
    expect(mocks.exportToPdf.mock.calls[0]?.[0]).toMatchObject({
      title: 'Ejercicios',
      fileName: 'ejercicios',
    });
    const body = mocks.exportToPdf.mock.calls[0]?.[0].table.body as string[][];
    expect(body.map((cells) => cells[0])).toEqual(['Press de banca', 'Sentadilla']);
  });

  it('disables the export when there are no exercises', () => {
    queryState.data = [];
    renderView();

    expect(screen.getByRole('button', { name: 'Exportar PDF' })).toBeDisabled();
  });
});
