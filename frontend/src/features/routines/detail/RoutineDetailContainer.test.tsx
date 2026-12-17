import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../../shared/api/apiError';
import type { Exercise } from '../../../shared/types/exercise';
import type { MuscleGroup } from '../../../shared/types/muscleGroup';
import type { Routine } from '../../../shared/types/routine';
import { RoutineDetailContainer } from './RoutineDetailContainer';

const mocks = vi.hoisted(() => ({
  useRoutineDetail: vi.fn(),
  useExercises: vi.fn(),
  useMuscleGroups: vi.fn(),
  useRoutineValidations: vi.fn(),
  useAccountNames: vi.fn(),
  useAuth: vi.fn(),
  submit: { mutate: vi.fn(), isPending: false, isSuccess: false, isError: false, error: null },
  resubmit: { mutate: vi.fn(), isPending: false, isSuccess: false, isError: false, error: null },
}));

vi.mock('../../../shared/auth/useAuth', () => ({ useAuth: mocks.useAuth }));

vi.mock('../../../shared/hooks/useSubmitRoutineForReview', () => ({
  useSubmitRoutineForReview: () => mocks.submit,
  useResubmitRejectedRoutine: () => mocks.resubmit,
}));

vi.mock('../api/useRoutines', () => ({
  useRoutineDetail: mocks.useRoutineDetail,
}));

vi.mock('../../../shared/hooks/useAuthorizedRoutinePrograms', () => ({
  useAuthorizedRoutinePrograms: () => ({ data: [{ id: 12, name: 'Fuerza general' }] }),
}));

vi.mock('../../../shared/hooks/useAccountNames', () => ({
  useAccountNames: mocks.useAccountNames,
}));

vi.mock('../../../shared/hooks/useExercises', () => ({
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
  name: 'Rutina demo 41',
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
  mocks.useAccountNames.mockReset();
  mocks.submit.mutate.mockReset();
  mocks.resubmit.mutate.mockReset();
  mocks.useAuth.mockReturnValue({
    user: {
      id: '7',
      email: 'laura@forjafit.demo',
      role: 'trainer',
      capabilities: { can_generate: true, can_validate: false },
    },
  });
  mocks.useAccountNames.mockReturnValue(new Map([[7, 'Laura Pérez']]));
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
    expect(screen.getAllByText('Pecho').length).toBeGreaterThan(0);
  });

  it('shows the program name and resolves the creator and reviewer names', () => {
    mocks.useRoutineValidations.mockReturnValue({
      data: [
        {
          id: 1,
          idRoutine: 41,
          idReviewer: 20,
          decision: 'APPROVED',
          validationDate: '2026-03-02',
        },
      ],
      isLoading: false,
      isError: false,
      isFetching: false,
      refetch: refetchValidations,
    });

    render(detailRoute());

    expect(screen.getByText('Fuerza general')).toBeInTheDocument();
    expect(screen.getByText('Creada por Laura Pérez')).toBeInTheDocument();
    expect(mocks.useAccountNames).toHaveBeenLastCalledWith([7, 20]);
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

  it('still shows the routine when only the review history fails, with a retry in its panel', async () => {
    mocks.useRoutineValidations.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      error: new ApiError(404, 'Not Found'),
      isFetching: false,
      refetch: refetchValidations,
    });
    const user = userEvent.setup();
    render(detailRoute());

    expect(screen.getByRole('heading', { name: 'Rutina demo 41' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(
      'No se pudo cargar el historial de revisiones.',
    );
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(refetchValidations).toHaveBeenCalledOnce();
    expect(refetch).not.toHaveBeenCalled();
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

  it('sends a draft to review from the detail', async () => {
    mocks.useRoutineDetail.mockReturnValue({
      data: { ...routine, status: 'DRAFT' },
      isLoading: false,
      isError: false,
      refetch,
    });
    render(detailRoute());

    await userEvent.click(screen.getByRole('button', { name: 'Enviar a revisión' }));

    expect(mocks.submit.mutate).toHaveBeenCalledWith(41);
  });

  it('offers no submission for routines that are not drafts', () => {
    render(detailRoute());

    expect(screen.queryByRole('button', { name: 'Enviar a revisión' })).not.toBeInTheDocument();
  });

  it('sends a rejected routine back to review from the detail', async () => {
    mocks.useRoutineDetail.mockReturnValue({
      data: { ...routine, status: 'REJECTED' },
      isLoading: false,
      isError: false,
      refetch,
    });
    render(detailRoute());

    expect(screen.queryByRole('button', { name: 'Enviar a revisión' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Reenviar a revisión' }));

    expect(mocks.resubmit.mutate).toHaveBeenCalledWith(41);
    expect(mocks.submit.mutate).not.toHaveBeenCalled();
  });
});
