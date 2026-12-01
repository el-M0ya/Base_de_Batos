import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { RoutineSummary } from './types';
import { RoutineListView } from './RoutineListView';

const programs = [
  { id: '7', name: 'Fuerza general' },
  { id: '12', name: 'Movilidad' },
];

const routines: RoutineSummary[] = [
  {
    routineId: '31',
    trainingProgramId: '7',
    trainerCreatorId: '4',
    creationDate: '2025-11-12',
    status: 'APPROVED',
  },
];

function renderView(overrides: Partial<Parameters<typeof RoutineListView>[0]> = {}) {
  const props: Parameters<typeof RoutineListView>[0] = {
    authorizedPrograms: programs,
    selectedProgramId: '7',
    routines,
    isLoading: false,
    isError: false,
    onProgramChange: vi.fn(),
    onRetry: vi.fn(),
    onOpenDetail: vi.fn(),
    ...overrides,
  };
  render(<RoutineListView {...props} />);
  return props;
}

describe('RoutineListView', () => {
  it('renders the routine fields and localized status', () => {
    renderView();

    expect(screen.getByRole('heading', { name: 'Rutinas' })).toBeInTheDocument();
    expect(screen.getByRole('table', { name: 'Tabla de rutinas' })).toBeInTheDocument();
    expect(screen.getByText('31')).toBeInTheDocument();
    expect(screen.getByText('4')).toBeInTheDocument();
    expect(screen.getByText('12/11/2025')).toBeInTheDocument();
    expect(screen.getByText('Aprobada')).toBeInTheDocument();
  });

  it('notifies the selected program without reimplementing table sorting', async () => {
    const user = userEvent.setup();
    const props = renderView();

    await user.selectOptions(screen.getByRole('combobox', { name: 'Programa' }), '12');

    expect(props.onProgramChange).toHaveBeenCalledWith('12');
  });

  it('opens the selected routine detail through its callback', async () => {
    const user = userEvent.setup();
    const props = renderView();

    await user.click(screen.getByRole('button', { name: 'Ver detalle de la rutina 31' }));

    expect(props.onOpenDetail).toHaveBeenCalledWith('31');
  });

  it('shows the shared loading state', () => {
    renderView({ isLoading: true });
    expect(screen.getByRole('status')).toHaveTextContent('Cargando');
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('shows an empty state when the selected program has no routines', () => {
    renderView({ isLoading: false, routines: [] });
    expect(screen.getByText('No hay rutinas para este programa')).toBeInTheDocument();
  });

  it('shows a generic error state and invokes retry', async () => {
    const user = userEvent.setup();
    const props = renderView({ isError: true });
    expect(screen.getByRole('alert')).toHaveTextContent('No se pudieron cargar los datos');
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(props.onRetry).toHaveBeenCalledOnce();
  });

  it('explains when no authorized programs are available', () => {
    renderView({ authorizedPrograms: [], selectedProgramId: '' });

    expect(screen.getByText('No hay programas autorizados')).toBeInTheDocument();
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
  });
});
