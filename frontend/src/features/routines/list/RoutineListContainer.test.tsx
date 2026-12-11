import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../../shared/api/apiError';
import type { RoutineSummary } from '../../../shared/types/routine';
import { RoutineListContainer } from './RoutineListContainer';

const mocks = vi.hoisted(() => ({
  useRoutines: vi.fn(),
  useAuthorizedRoutinePrograms: vi.fn(),
}));

vi.mock('../api/useRoutines', () => ({
  useRoutines: mocks.useRoutines,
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
  mocks.useRoutines.mockReset();
  mocks.useAuthorizedRoutinePrograms.mockReset();
  mocks.useRoutines.mockReturnValue({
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
  it('queries only the program explicitly selected from authorized options', async () => {
    const user = userEvent.setup();
    renderList();

    expect(mocks.useRoutines).toHaveBeenLastCalledWith(null);
    await user.selectOptions(screen.getByRole('combobox', { name: 'Programa' }), '12');

    expect(mocks.useRoutines).toHaveBeenLastCalledWith(12);
    expect(screen.getByRole('table', { name: 'Tabla de rutinas' })).toBeInTheDocument();
  });

  it('automatically selects the sole authorized program', () => {
    mocks.useAuthorizedRoutinePrograms.mockReturnValue({
      data: [{ id: 7, name: 'Fuerza general' }],
      isLoading: false,
      isError: false,
      isFetching: false,
      refetch: refetchPrograms,
    });
    renderList();

    expect(mocks.useRoutines).toHaveBeenLastCalledWith(7);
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

    expect(mocks.useRoutines).toHaveBeenLastCalledWith(null);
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
    expect(mocks.useRoutines).toHaveBeenLastCalledWith(null);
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
    expect(mocks.useRoutines).toHaveBeenLastCalledWith(null);
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(refetchPrograms).toHaveBeenCalledOnce();
  });

  it('retries a failed routine query without exposing authorization details', async () => {
    const user = userEvent.setup();
    const sensitiveError = new ApiError(
      403,
      'No autorizado para consultar el programa 99.',
      'FORBIDDEN',
    );
    mocks.useRoutines.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      error: sensitiveError,
      refetch,
    });

    mocks.useAuthorizedRoutinePrograms.mockReturnValue({
      data: [{ id: 7, name: 'Fuerza general' }],
      isLoading: false,
      isError: false,
      isFetching: false,
      refetch: refetchPrograms,
    });
    renderList();

    expect(screen.getByRole('alert')).toHaveTextContent('No se pudieron cargar los datos');
    expect(screen.queryByText(sensitiveError.message)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(refetch).toHaveBeenCalledOnce();
  });

  it('navigates to the selected routine detail from its row', async () => {
    const user = userEvent.setup();
    renderList();

    await user.selectOptions(screen.getByRole('combobox', { name: 'Programa' }), '12');
    await user.click(screen.getByRole('button', { name: 'Ver detalle de la rutina 31' }));

    expect(screen.getByText('Detalle de rutina abierto')).toBeInTheDocument();
  });
});
