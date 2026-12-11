import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../../shared/api/apiError';
import type { Exercise } from '../../exercises/api/types';
import type { MuscleGroup } from '../../../shared/types/muscleGroup';
import type { Routine } from '../../../shared/types/routine';
import { RoutineDetailContainer } from './RoutineDetailContainer';

const mocks = vi.hoisted(() => ({
  useRoutineDetail: vi.fn(),
  useExercises: vi.fn(),
  useMuscleGroups: vi.fn(),
  useRoutineValidations: vi.fn(),
}));

vi.mock('../api/useRoutines', () => ({
  useRoutineDetail: mocks.useRoutineDetail,
}));

vi.mock('../../exercises/api/useExercises', () => ({
  useExercises: mocks.useExercises,
}));

vi.mock('../../../shared/hooks/useMuscleGroups', () => ({
  useMuscleGroups: mocks.useMuscleGroups,
}));

vi.mock('../../routines-review/api/useRoutineReview', () => ({
  useRoutineValidations: mocks.useRoutineValidations,
}));

const routine: Routine = {
  id: 41,
  idWorkoutProgram: 12,
  idTrainerCreator: 7,
  creationDate: '2026-03-01',
  status: 'APPROVED',
  parameters: {
    totalExercises: 1,
    intensityLevel: 'HIGH',
    cardioRatio: 0,
    strengthRatio: 100,
    flexibilityRatio: 0,
    coveredMuscleGroupIds: [3],
  },
  composition: [{ idExercise: 1, executionOrder: 1, sets: 3, repetitions: 8, restSeconds: 45 }],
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
const refetchValidations = vi.fn();

function detailRoute(initialEntry = '/routines/41') {
  return (
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/routines/:id" element={<RoutineDetailContainer />} />
        <Route path="/routines" element={<h1>Listado de rutinas</h1>} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  mocks.useRoutineDetail.mockReset();
  mocks.useExercises.mockReset();
  mocks.useMuscleGroups.mockReset();
  mocks.useRoutineValidations.mockReset();
  mocks.useRoutineDetail.mockReturnValue({
    data: routine,
    isLoading: false,
    isError: false,
    refetch,
  });
  mocks.useExercises.mockReturnValue({ data: exercises });
  mocks.useMuscleGroups.mockReturnValue({ data: muscleGroups });
  mocks.useRoutineValidations.mockReturnValue({
    data: [],
    isLoading: false,
    isError: false,
    isFetching: false,
    refetch: refetchValidations,
  });
});

describe('RoutineDetailContainer', () => {
  it('reads the routine identifier from the route and resolves catalog names', () => {
    render(detailRoute());

    expect(mocks.useRoutineDetail).toHaveBeenCalledWith('41');
    expect(mocks.useRoutineValidations).toHaveBeenCalledWith(41);
    expect(screen.getByText('Press de banca')).toBeInTheDocument();
    expect(screen.getByText('Pecho')).toBeInTheDocument();
  });

  it('shows loading and generic error states and retries the detail query', async () => {
    const { rerender } = render(detailRoute());
    mocks.useRoutineDetail.mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
      refetch,
    });
    rerender(detailRoute());
    expect(screen.getByRole('status')).toHaveTextContent('Cargando rutina');

    const user = userEvent.setup();
    const error = new ApiError(
      403,
      'No autorizado para consultar la rutina del programa 12.',
      'FORBIDDEN',
    );
    mocks.useRoutineDetail.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      error,
      refetch,
    });
    rerender(detailRoute());
    expect(screen.getByRole('alert')).toHaveTextContent('No se pudieron cargar los datos');
    expect(screen.queryByText(error.message)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(refetch).toHaveBeenCalledOnce();
    expect(refetchValidations).toHaveBeenCalledOnce();
  });

  it('shows not found when the routine identifier has no result', () => {
    mocks.useRoutineDetail.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: false,
      refetch,
    });

    render(detailRoute('/routines/invalid'));

    expect(mocks.useRoutineDetail).toHaveBeenCalledWith('invalid');
    expect(screen.getByText('Rutina no encontrada')).toBeInTheDocument();
  });

  it('renders not found for a routine that the API reports as missing', () => {
    mocks.useRoutineDetail.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      error: new ApiError(404, 'La rutina no existe.', 'ROUTINE_NOT_FOUND'),
      refetch,
    });

    render(detailRoute());

    expect(screen.getByText('Rutina no encontrada')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('does not query when a detail container has no route identifier', () => {
    mocks.useRoutineDetail.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: false,
      refetch,
    });

    render(
      <MemoryRouter>
        <RoutineDetailContainer />
      </MemoryRouter>,
    );

    expect(mocks.useRoutineDetail).toHaveBeenCalledWith(undefined);
    expect(screen.getByText('Rutina no encontrada')).toBeInTheDocument();
  });

  it('returns to the routine list from the detail view', async () => {
    const user = userEvent.setup();
    render(detailRoute());

    await user.click(screen.getByRole('link', { name: 'Volver a rutinas' }));

    expect(screen.getByRole('heading', { name: 'Listado de rutinas' })).toBeInTheDocument();
  });
});
