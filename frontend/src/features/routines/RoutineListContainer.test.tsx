import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { RoutineSummary } from './types';
import { RoutineListContainer } from './RoutineListContainer';

const mocks = vi.hoisted(() => ({
  useRoutines: vi.fn(),
}));

vi.mock('./useRoutines', () => ({
  useRoutines: mocks.useRoutines,
}));

const programs = [
  { id: '7', name: 'Fuerza general' },
  { id: '12', name: 'Movilidad' },
];

const routines: RoutineSummary[] = [
  {
    routineId: '31',
    trainingProgramId: '12',
    trainerCreatorId: '4',
    creationDate: '2025-11-12',
    status: 'APPROVED',
  },
];

const refetch = vi.fn();

beforeEach(() => {
  refetch.mockReset();
  mocks.useRoutines.mockReset();
  mocks.useRoutines.mockReturnValue({
    data: routines,
    isLoading: false,
    isError: false,
    refetch,
  });
});

describe('RoutineListContainer', () => {
  it('queries only the program explicitly selected from authorized options', async () => {
    const user = userEvent.setup();
    render(<RoutineListContainer authorizedPrograms={programs} onOpenDetail={vi.fn()} />);

    expect(mocks.useRoutines).toHaveBeenLastCalledWith(null);
    await user.selectOptions(screen.getByRole('combobox', { name: 'Programa' }), '12');

    expect(mocks.useRoutines).toHaveBeenLastCalledWith('12');
    expect(screen.getByRole('table', { name: 'Tabla de rutinas' })).toBeInTheDocument();
  });

  it('automatically selects the sole authorized program', () => {
    render(
      <RoutineListContainer
        authorizedPrograms={[{ id: '7', name: 'Fuerza general' }]}
        onOpenDetail={vi.fn()}
      />,
    );

    expect(mocks.useRoutines).toHaveBeenLastCalledWith('7');
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
  });

  it('does not query when there are no authorized program options', () => {
    render(<RoutineListContainer authorizedPrograms={[]} onOpenDetail={vi.fn()} />);

    expect(mocks.useRoutines).toHaveBeenLastCalledWith(null);
    expect(screen.getByText('No hay programas autorizados')).toBeInTheDocument();
  });

  it('retries a failed query without exposing authorization details', async () => {
    const user = userEvent.setup();
    const sensitiveError = new Error('403: no autorizado para el programa 99');
    mocks.useRoutines.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      error: sensitiveError,
      refetch,
    });

    render(
      <RoutineListContainer
        authorizedPrograms={[{ id: '7', name: 'Fuerza general' }]}
        onOpenDetail={vi.fn()}
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('No se pudieron cargar los datos');
    expect(screen.queryByText(sensitiveError.message)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(refetch).toHaveBeenCalledOnce();
  });
});
