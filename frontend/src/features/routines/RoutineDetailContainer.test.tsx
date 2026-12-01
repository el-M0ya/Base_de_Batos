import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Exercise } from '../exercises/types';
import type { MuscleGroup } from '../../shared/types/muscleGroup';
import type { RoutineDetail } from './types';
import { RoutineDetailContainer } from './RoutineDetailContainer';

const mocks = vi.hoisted(() => ({
  useRoutineDetail: vi.fn(),
  useExercises: vi.fn(),
  useMuscleGroups: vi.fn(),
}));

vi.mock('./useRoutines', () => ({
  useRoutineDetail: mocks.useRoutineDetail,
}));

vi.mock('../exercises/useExercises', () => ({
  useExercises: mocks.useExercises,
}));

vi.mock('../../shared/hooks/useMuscleGroups', () => ({
  useMuscleGroups: mocks.useMuscleGroups,
}));

const routine: RoutineDetail = {
  routineId: '41',
  trainingProgramId: '12',
  trainerCreatorId: '7',
  creationDate: '2026-03-01',
  status: 'APPROVED',
  parameters: {
    totalExercises: 1,
    intensityLevel: 'HIGH',
    cardioRatio: '0',
    strengthRatio: '100',
    flexibilityRatio: '0',
    coveredMuscleGroupIds: ['3'],
  },
  composition: [{ exerciseId: '1', executionOrder: 1, sets: 3, repetitions: 8, restSeconds: 45 }],
  structure: { blocks: [] },
};

const exercises: Exercise[] = [
  {
    id: '1',
    name: 'Press de banca',
    exerciseType: 'strength',
    intensity: 'HIGH',
    muscleGroupId: '3',
    muscleGroupName: 'Pecho',
    trainerId: '7',
  },
];

const muscleGroups: MuscleGroup[] = [{ id: '3', name: 'Pecho', description: '' }];
const refetch = vi.fn();

beforeEach(() => {
  mocks.useRoutineDetail.mockReset();
  mocks.useExercises.mockReset();
  mocks.useMuscleGroups.mockReset();
  mocks.useRoutineDetail.mockReturnValue({
    data: routine,
    isLoading: false,
    isError: false,
    refetch,
  });
  mocks.useExercises.mockReturnValue({ data: exercises });
  mocks.useMuscleGroups.mockReturnValue({ data: muscleGroups });
});

describe('RoutineDetailContainer', () => {
  it('queries the selected routine and resolves catalog names', () => {
    render(<RoutineDetailContainer routineId="41" />);

    expect(mocks.useRoutineDetail).toHaveBeenCalledWith('41');
    expect(screen.getByText('Press de banca')).toBeInTheDocument();
    expect(screen.getByText('Pecho')).toBeInTheDocument();
  });

  it('shows loading and generic error states and retries the detail query', async () => {
    const { rerender } = render(<RoutineDetailContainer routineId="41" />);
    mocks.useRoutineDetail.mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
      refetch,
    });
    rerender(<RoutineDetailContainer routineId="41" />);
    expect(screen.getByRole('status')).toHaveTextContent('Cargando rutina');

    const user = userEvent.setup();
    const error = new Error('403: no autorizado para el programa 12');
    mocks.useRoutineDetail.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      error,
      refetch,
    });
    rerender(<RoutineDetailContainer routineId="41" />);
    expect(screen.getByRole('alert')).toHaveTextContent('No se pudieron cargar los datos');
    expect(screen.queryByText(error.message)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(refetch).toHaveBeenCalledOnce();
  });

  it('shows not found when the routine identifier has no result', () => {
    mocks.useRoutineDetail.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: false,
      refetch,
    });

    render(<RoutineDetailContainer routineId="invalid" />);

    expect(screen.getByText('Rutina no encontrada')).toBeInTheDocument();
  });
});
