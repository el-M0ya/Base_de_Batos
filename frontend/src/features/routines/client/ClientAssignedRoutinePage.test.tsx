import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../../shared/api/apiError';
import type { Exercise } from '../../exercises/api/types';
import type { MuscleGroup } from '../../../shared/types/muscleGroup';
import type { Routine } from '../../../shared/types/routine';
import { findActiveAssignmentId } from '../../training-sessions/api/activeAssignment';
import { ClientAssignedRoutinePage } from './ClientAssignedRoutinePage';

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  useClientActiveRoutine: vi.fn(),
  useClientAssignments: vi.fn(),
  useExercises: vi.fn(),
  useMuscleGroups: vi.fn(),
  refetchRoutine: vi.fn(),
  refetchAssignments: vi.fn(),
  refetchExercises: vi.fn(),
  refetchMuscleGroups: vi.fn(),
}));

vi.mock('../../../shared/auth/useAuth', () => ({
  useAuth: mocks.useAuth,
}));

vi.mock('../api/useRoutines', () => ({
  useClientActiveRoutine: mocks.useClientActiveRoutine,
}));

vi.mock('../../routine-assignment/api/useRoutineAssignment', () => ({
  useClientAssignments: mocks.useClientAssignments,
}));

vi.mock('../../../shared/hooks/useAccountNames', () => ({
  useAccountNames: () => new Map([[7, 'Laura Pérez']]),
}));

vi.mock('../../exercises/api/useExercises', () => ({
  useExercises: mocks.useExercises,
}));

vi.mock('../../../shared/hooks/useMuscleGroups', () => ({
  useMuscleGroups: mocks.useMuscleGroups,
}));

vi.mock('../../training-sessions/TrainingSessionsSection', () => ({
  TrainingSessionsSection: () => null,
}));

const routine: Routine = {
  id: 51,
  name: 'Rutina demo 51',
  idWorkoutProgram: 12,
  idTrainerCreator: 7,
  creationDate: '2026-06-01',
  status: 'APPROVED',
  parameters: {
    totalExercises: 1,
    intensityLevel: 'HIGH',
    strengthRatio: 75,
    cardioRatio: 25,
    flexibilityRatio: 0,
    coveredMuscleGroupIds: [3],
  },
  composition: [
    { idExercise: 2, executionOrder: 2, sets: 4, repetitions: 10, restSeconds: 60 },
    { idExercise: 1, executionOrder: 1, sets: 3, repetitions: 8, restSeconds: 45 },
  ],
  structure: {
    blocks: [
      {
        type: 'CIRCUIT',
        order: 1,
        rounds: 2,
        restBetweenRoundsSec: 60,
        blocks: [
          {
            type: 'SET',
            order: 1,
            exerciseId: 1,
            sets: 3,
            reps: 8,
            restSec: 45,
          },
        ],
      },
    ],
  },
};

const exercises: Exercise[] = [
  {
    id: 'exercise-1',
    name: 'Press de banca',
    exerciseType: 'fuerza',
    intensity: 'alto',
    muscleGroupId: '3',
    muscleGroupName: 'Pecho',
    trainerId: '7',
  },
  {
    id: 'exercise-2',
    name: 'Remo sentado',
    exerciseType: 'fuerza',
    intensity: 'medio',
    muscleGroupId: '3',
    muscleGroupName: 'Pecho',
    trainerId: '7',
  },
];

const muscleGroups: MuscleGroup[] = [{ id: 'muscle-group-3', name: 'Pecho', description: '' }];

function setRoutineQuery(overrides: Record<string, unknown> = {}): void {
  mocks.useClientActiveRoutine.mockReturnValue({
    data: routine,
    isLoading: false,
    isError: false,
    isFetching: false,
    refetch: mocks.refetchRoutine,
    ...overrides,
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.useAuth.mockReturnValue({ user: { id: '401', role: 'client' } });
  setRoutineQuery();
  mocks.useClientAssignments.mockReturnValue({
    data: [
      { id: '900', routineId: '41', startDate: '2026-12-01', endDate: null },
      { id: '901', routineId: '51', startDate: '2026-12-02', endDate: null },
    ],
    isLoading: false,
    isError: false,
    refetch: mocks.refetchAssignments,
  });
  mocks.useExercises.mockReturnValue({ data: exercises, refetch: mocks.refetchExercises });
  mocks.useMuscleGroups.mockReturnValue({
    data: muscleGroups,
    refetch: mocks.refetchMuscleGroups,
  });
});

describe('ClientAssignedRoutinePage', () => {
  it('finds the assignment by routine id instead of list position', () => {
    expect(
      findActiveAssignmentId(51, [
        { id: '900', routineId: '41' },
        { id: '901', routineId: '51' },
      ]),
    ).toBe('901');
    expect(findActiveAssignmentId(52, [])).toBeNull();
  });

  it('uses only the authenticated user id for the active-routine query', () => {
    render(<ClientAssignedRoutinePage />);

    expect(mocks.useClientActiveRoutine).toHaveBeenCalledWith('401');
  });

  it('presents the routine with creator, assignment dates, numbers and its training plan', () => {
    render(<ClientAssignedRoutinePage />);

    expect(screen.getByRole('heading', { level: 1, name: 'Rutina demo 51' })).toBeInTheDocument();
    expect(screen.getByText('Tu rutina activa')).toBeInTheDocument();
    expect(screen.getByText('Creada por Laura Pérez')).toBeInTheDocument();
    // The active assignment is the one of routine 51, which has no end date.
    expect(screen.getByText('Desde el 2 dic 2026')).toBeInTheDocument();
    expect(screen.getAllByText('Aprobada')).toHaveLength(1);
    expect(within(screen.getByLabelText('Resumen de la rutina')).getByText('Alto')).toBeVisible();

    const mix = within(screen.getByRole('list', { name: 'Reparto por tipo de ejercicio' }));
    expect(mix.getByText('Fuerza').nextSibling?.textContent?.replace(/\s/g, ' ')).toBe('75 %');
    expect(
      within(screen.getByRole('region', { name: 'Grupos musculares' })).getByText('Pecho'),
    ).toBeInTheDocument();

    // The circuit from the block structure, with its exercise numbered inside.
    const plan = within(screen.getByRole('region', { name: 'Plan de entrenamiento' }));
    expect(plan.getByRole('heading', { name: 'Circuito' })).toBeInTheDocument();
    expect(plan.getByText('2 rondas')).toBeInTheDocument();
    const exercise = within(plan.getByRole('article'));
    expect(exercise.getByText('Press de banca')).toBeInTheDocument();
    expect(exercise.getByText('3 series × 8 repeticiones')).toBeInTheDocument();
    expect(exercise.getByText('45 s de descanso')).toBeInTheDocument();
  });

  it('shows an end date when the assignment has one', () => {
    mocks.useClientAssignments.mockReturnValue({
      data: [{ id: '901', routineId: '51', startDate: '2026-12-02', endDate: '2026-12-31' }],
      isLoading: false,
      isError: false,
      refetch: mocks.refetchAssignments,
    });

    render(<ClientAssignedRoutinePage />);

    expect(screen.getByText('Del 2 dic 2026 al 31 dic 2026')).toBeInTheDocument();
  });

  it('shows the loading state while the active routine is being fetched', () => {
    setRoutineQuery({ data: undefined, isLoading: true });

    render(<ClientAssignedRoutinePage />);

    expect(screen.getByRole('status')).toHaveTextContent('Cargando rutina activa');
  });

  it('treats an HTTP 404 as no active routine', () => {
    setRoutineQuery({
      data: undefined,
      isLoading: false,
      isError: true,
      error: new ApiError(404, 'No active routine.', 'RESOURCE_NOT_FOUND'),
    });

    render(<ClientAssignedRoutinePage />);

    expect(screen.getByText('Todavía no tienes una rutina activa')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it.each([401, 403, 500])(
    'shows an error and retry for HTTP %s, not an empty state',
    async (status) => {
      const user = userEvent.setup();
      setRoutineQuery({
        data: undefined,
        isLoading: false,
        isError: true,
        error: new ApiError(status, 'Request failed.'),
      });

      render(<ClientAssignedRoutinePage />);

      expect(screen.getByRole('alert')).toHaveTextContent('No se pudieron cargar los datos');
      expect(screen.queryByText('Todavía no tienes una rutina activa')).not.toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Reintentar' }));
      expect(mocks.refetchRoutine).toHaveBeenCalledOnce();
      expect(mocks.refetchExercises).toHaveBeenCalledOnce();
      expect(mocks.refetchMuscleGroups).toHaveBeenCalledOnce();
    },
  );
});
