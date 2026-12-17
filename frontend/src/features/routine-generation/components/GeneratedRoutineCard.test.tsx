import { describe, expect, it, vi } from 'vitest';
import type { Routine } from '../../../shared/types/routine';
import { renderWithProviders, screen, within } from '../../../test/test-utils';
import { GeneratedRoutineCard } from './GeneratedRoutineCard';

/** Generated routine with two exercises, listed out of order on purpose. */
const routine: Routine = {
  id: 3001,
  name: 'Fuerza A',
  idWorkoutProgram: 1,
  idTrainerCreator: 10,
  creationDate: '2026-12-05',
  status: 'DRAFT',
  parameters: {
    totalExercises: 2,
    intensityLevel: 'MEDIUM',
    strengthRatio: 50,
    cardioRatio: 50,
    flexibilityRatio: 0,
    coveredMuscleGroupIds: [1],
  },
  composition: [
    { idExercise: 8, executionOrder: 2, sets: 3, repetitions: 10, restSeconds: 60 },
    { idExercise: 5, executionOrder: 1, sets: 3, repetitions: 10, restSeconds: 60 },
  ],
  structure: { blocks: [] },
};

const names = new Map([
  [5, 'Remo con barra'],
  [8, 'Saltos al cajón'],
]);

/** Renders the card with spies for its actions. */
function renderCard(overrides: Partial<Parameters<typeof GeneratedRoutineCard>[0]> = {}) {
  const onGenerateAnother = vi.fn();
  const onViewRoutine = vi.fn();
  const onSubmitForReview = vi.fn();
  const rendered = renderWithProviders(
    <GeneratedRoutineCard
      routine={routine}
      programName="Fuerza"
      intensity="medio"
      exerciseNames={names}
      onGenerateAnother={onGenerateAnother}
      onViewRoutine={onViewRoutine}
      onSubmitForReview={onSubmitForReview}
      isSubmitting={false}
      isSubmitted={false}
      submitError={undefined}
      {...overrides}
    />,
  );
  return { ...rendered, onGenerateAnother, onViewRoutine, onSubmitForReview };
}

describe('GeneratedRoutineCard', () => {
  it('summarizes the routine and takes the focus', () => {
    renderCard();

    const heading = screen.getByRole('heading', { name: 'Rutina «Fuerza A» generada' });
    expect(heading).toHaveFocus();
    expect(screen.getByText(/^Está en borrador/)).toBeInTheDocument();
    expect(screen.getByText('Fuerza')).toBeInTheDocument();
    expect(screen.getByText('Media')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
  });

  it('lists the exercises by name in execution order with the prescription written once', () => {
    renderCard();

    const items = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(items.map((item) => item.textContent)).toEqual(['Remo con barra', 'Saltos al cajón']);
    expect(
      screen.getByText('Todos: 3 series × 10 repeticiones · 60 s de descanso'),
    ).toBeInTheDocument();
  });

  it('writes the prescription on each row when the exercises differ', () => {
    renderCard({
      routine: {
        ...routine,
        composition: [
          { idExercise: 5, executionOrder: 1, sets: 4, repetitions: 8, restSeconds: 90 },
          { idExercise: 8, executionOrder: 2, sets: 3, repetitions: 10, restSeconds: 60 },
        ],
      },
    });

    expect(screen.queryByText(/^Todos:/)).not.toBeInTheDocument();
    expect(screen.getByText('4 series × 8 repeticiones · 90 s de descanso')).toBeInTheDocument();
  });

  it('shows exercise ids until the names arrive', () => {
    renderCard({ exerciseNames: undefined });

    expect(screen.getByText('Ejercicio #5')).toBeInTheDocument();
    expect(screen.getByText('Ejercicio #8')).toBeInTheDocument();
  });

  it('offers to generate another routine or open this one', async () => {
    const { user, onGenerateAnother, onViewRoutine } = renderCard();

    await user.click(screen.getByRole('button', { name: 'Generar otra' }));
    await user.click(screen.getByRole('button', { name: 'Ver rutina' }));

    expect(onGenerateAnother).toHaveBeenCalledOnce();
    expect(onViewRoutine).toHaveBeenCalledOnce();
  });

  it('sends the draft to review and shows why it failed', async () => {
    const { user, onSubmitForReview } = renderCard({ submitError: 'No se pudo enviar.' });

    await user.click(screen.getByRole('button', { name: 'Enviar a revisión' }));

    expect(onSubmitForReview).toHaveBeenCalledOnce();
    expect(screen.getByRole('alert')).toHaveTextContent('No se pudo enviar.');
  });

  it('says the routine is pending once sent and drops the button', () => {
    renderCard({ isSubmitted: true });

    expect(
      screen.getByText('Enviada a revisión: un jefe de sala la validará.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Enviar a revisión' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ver rutina' })).toBeInTheDocument();
  });
});
