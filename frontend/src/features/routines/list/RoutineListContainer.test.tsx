import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../../shared/api/apiError';
import type { RoutineSummary } from '../../../shared/types/routine';
import { RoutineListContainer } from './RoutineListContainer';

const mocks = vi.hoisted(() => ({
  useRoutinesForPrograms: vi.fn(),
  useAuthorizedRoutinePrograms: vi.fn(),
}));

vi.mock('../api/useRoutines', () => ({
  useRoutinesForPrograms: mocks.useRoutinesForPrograms,
  useAuthorizedRoutinePrograms: mocks.useAuthorizedRoutinePrograms,
}));

const programs = [
  { id: 7, name: 'Fuerza general' },
  { id: 12, name: 'Movilidad' },
];

const routines: RoutineSummary[] = [
  {
    id: 31,
    idWorkoutProgram: 12,
    idTrainerCreator: 4,
    creationDate: '2025-11-12',
    status: 'APPROVED',
  },
  {
    id: 35,
    idWorkoutProgram: 7,
    idTrainerCreator: 9,
    creationDate: '2025-11-15',
    status: 'PENDING_REVIEW',
  },
];

const refetch = vi.fn();
const refetchPrograms = vi.fn();

function renderList() {
  return render(
    <MemoryRouter initialEntries={['/routines']}>
      <Routes>
        <Route path="/routines" element={<RoutineListContainer />} />
        <Route path="/routines/:id" element={<p>Detalle de rutina abierto</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  refetch.mockReset();
  refetchPrograms.mockReset();
  mocks.useRoutinesForPrograms.mockReset();
  mocks.useAuthorizedRoutinePrograms.mockReset();
  mocks.useRoutinesForPrograms.mockReturnValue({
    data: routines,
    isLoading: false,
    isError: false,
    refetch,
  });
  mocks.useAuthorizedRoutinePrograms.mockReturnValue({
    data: programs,
    isLoading: false,
    isError: false,
    isFetching: false,
    refetch: refetchPrograms,
  });
});

describe('RoutineListContainer', () => {
  it('shows the routines of every authorized program by default', () => {
    renderList();

    expect(mocks.useRoutinesForPrograms).toHaveBeenLastCalledWith([7, 12]);
    expect(screen.getByRole('combobox', { name: 'Programa' })).toHaveValue('');
    expect(screen.getByRole('button', { name: 'Ver detalle de la rutina 31' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ver detalle de la rutina 35' })).toBeInTheDocument();
  });

  it('keeps only the routines of the program chosen as filter', async () => {
    const user = userEvent.setup();
    renderList();

    await user.selectOptions(screen.getByRole('combobox', { name: 'Programa' }), '12');

    expect(screen.getByRole('button', { name: 'Ver detalle de la rutina 31' })).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Ver detalle de la rutina 35' }),
    ).not.toBeInTheDocument();

    await user.selectOptions(screen.getByRole('combobox', { name: 'Programa' }), '');
    expect(screen.getByRole('button', { name: 'Ver detalle de la rutina 35' })).toBeInTheDocument();
  });

  it('hides the filter when there is a single authorized program', () => {
    mocks.useAuthorizedRoutinePrograms.mockReturnValue({
      data: [{ id: 7, name: 'Fuerza general' }],
      isLoading: false,
      isError: false,
      isFetching: false,
      refetch: refetchPrograms,
    });
    renderList();

    expect(mocks.useRoutinesForPrograms).toHaveBeenLastCalledWith([7]);
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
  });

  it('does not query when there are no authorized program options', () => {
    mocks.useAuthorizedRoutinePrograms.mockReturnValue({
      data: [],
      isLoading: false,
      isError: false,
      isFetching: false,
      refetch: refetchPrograms,
    });
    renderList();

    expect(mocks.useRoutinesForPrograms).toHaveBeenLastCalledWith([]);
    expect(screen.getByText('No hay programas autorizados')).toBeInTheDocument();
  });

  it('shows authorized-program loading and does not query routines yet', () => {
    mocks.useAuthorizedRoutinePrograms.mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
      isFetching: true,
      refetch: refetchPrograms,
    });

    renderList();

    expect(screen.getByRole('status')).toHaveTextContent('Cargando programas autorizados');
    expect(mocks.useRoutinesForPrograms).toHaveBeenLastCalledWith([]);
  });

  it('retries authorized-program failures without exposing protected program details', async () => {
    const user = userEvent.setup();
    const sensitiveError = new ApiError(
      403,
      'No autorizado para consultar el programa 99.',
      'FORBIDDEN',
    );
    mocks.useAuthorizedRoutinePrograms.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      isFetching: false,
      error: sensitiveError,
      refetch: refetchPrograms,
    });

    renderList();

    expect(screen.getByRole('alert')).toHaveTextContent('No se pudieron cargar los datos');
    expect(screen.queryByText(sensitiveError.message)).not.toBeInTheDocument();
    expect(mocks.useRoutinesForPrograms).toHaveBeenLastCalledWith([]);
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(refetchPrograms).toHaveBeenCalledOnce();
  });

  it('retries failed routine queries with a generic error', async () => {
    const user = userEvent.setup();
    mocks.useRoutinesForPrograms.mockReturnValue({
      data: [],
      isLoading: false,
      isError: true,
      refetch,
    });
    renderList();

    expect(screen.getByRole('alert')).toHaveTextContent('No se pudieron cargar los datos');
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(refetch).toHaveBeenCalledOnce();
  });

  it('navigates to the selected routine detail from its row', async () => {
    const user = userEvent.setup();
    renderList();

    await user.click(screen.getByRole('button', { name: 'Ver detalle de la rutina 31' }));

    expect(screen.getByText('Detalle de rutina abierto')).toBeInTheDocument();
  });
});
