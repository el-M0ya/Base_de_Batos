import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type { RoutineSummary } from '../../../shared/types/routine';
import { RoutineListView, type RoutineListViewProps } from './RoutineListView';

const programs = [
  { id: 7, name: 'Fuerza general' },
  { id: 12, name: 'Movilidad' },
];

const approvedRoutine: RoutineSummary = {
  id: 31,
  name: 'Press y sentadilla',
  idWorkoutProgram: 7,
  idTrainerCreator: 4,
  creationDate: '2025-11-12',
  status: 'APPROVED',
};

const routines: RoutineSummary[] = [
  approvedRoutine,
  {
    id: 40,
    name: 'Movilidad de hombro',
    idWorkoutProgram: 12,
    idTrainerCreator: 5,
    creationDate: '2025-11-20',
    status: 'PENDING_REVIEW',
  },
];

function renderView(overrides: Partial<RoutineListViewProps> = {}) {
  const props: RoutineListViewProps = {
    authorizedPrograms: programs,
    selectedProgramId: '',
    selectedStatus: 'ALL',
    routines,
    totalCount: 2,
    statusCounts: { DRAFT: 0, PENDING_REVIEW: 1, APPROVED: 1, REJECTED: 0, REPLACED: 0 },
    creatorNames: new Map([[4, 'Laura Pérez']]),
    isLoading: false,
    isError: false,
    onProgramChange: vi.fn(),
    onStatusChange: vi.fn(),
    onRetry: vi.fn(),
    ...overrides,
  };
  render(
    <MemoryRouter>
      <RoutineListView {...props} />
    </MemoryRouter>,
  );
  return props;
}

describe('RoutineListView', () => {
  it('shows each routine as a card linking to its detail', () => {
    renderView();

    expect(screen.getByRole('heading', { name: 'Rutinas' })).toBeInTheDocument();
    expect(screen.getByText('2 rutinas')).toBeInTheDocument();
    const list = screen.getByRole('list', { name: 'Lista de rutinas' });
    const card = within(list).getByRole('link', { name: /Press y sentadilla/ });
    expect(card).toHaveAttribute('href', '/routines/31');
    expect(card).toHaveTextContent('Fuerza general');
    expect(card).toHaveTextContent('Creada por Laura Pérez');
    expect(card).toHaveTextContent('Creada el 12 nov 2025');
    expect(card).toHaveTextContent('Aprobada');
    // Without a resolved name, the card keeps the id reference.
    const otherCard = within(list).getByRole('link', { name: /Movilidad de hombro/ });
    expect(otherCard).toHaveTextContent('Movilidad');
    expect(otherCard).toHaveTextContent('Creada por Entrenador #5');
  });

  it('leaves out the program name once a program is chosen', () => {
    renderView({ selectedProgramId: '7', routines: [approvedRoutine], totalCount: 1 });

    expect(screen.getByRole('link', { name: /Press y sentadilla/ })).not.toHaveTextContent(
      'Fuerza general',
    );
  });

  it('offers "all programs" and reports the chosen program', async () => {
    const user = userEvent.setup();
    const props = renderView();

    const select = screen.getByRole('combobox', { name: 'Programa' });
    expect(select).toHaveDisplayValue('Todos los programas');
    await user.selectOptions(select, '12');

    expect(props.onProgramChange).toHaveBeenCalledWith('12');
  });

  it('shows status chips only for statuses with routines, with their counters', async () => {
    const user = userEvent.setup();
    const props = renderView();

    const chips = screen.getByRole('group', { name: 'Estado' });
    expect(within(chips).getByRole('radio', { name: 'Todas 2' })).toBeChecked();
    expect(within(chips).getByRole('radio', { name: 'Pendientes 1' })).toBeInTheDocument();
    expect(within(chips).queryByRole('radio', { name: /Rechazadas/ })).not.toBeInTheDocument();

    await user.click(within(chips).getByRole('radio', { name: /Aprobadas/ }));
    expect(props.onStatusChange).toHaveBeenCalledWith('APPROVED');
  });

  it('hides the program select with a single authorized program', () => {
    renderView({ authorizedPrograms: [{ id: 7, name: 'Fuerza general' }] });
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
  });

  it('shows the shared loading state', () => {
    renderView({ isLoading: true });
    expect(screen.getByRole('status')).toHaveTextContent('Cargando');
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('explains an empty list with and without a program filter', () => {
    renderView({ routines: [], totalCount: 0 });
    expect(screen.getByText('No hay rutinas')).toBeInTheDocument();
  });

  it('explains an empty program', () => {
    renderView({ selectedProgramId: '7', routines: [], totalCount: 0 });
    expect(screen.getByText('No hay rutinas para este programa')).toBeInTheDocument();
  });

  it('explains when no routine has the chosen status', () => {
    renderView({ selectedStatus: 'REJECTED', routines: [], totalCount: 2 });
    expect(screen.getByText('No hay rutinas con este estado')).toBeInTheDocument();
    // The selected chip stays visible even with zero routines, so it can be changed back.
    expect(screen.getByRole('radio', { name: 'Rechazadas 0' })).toBeChecked();
  });

  it('shows a generic error state and invokes retry', async () => {
    const user = userEvent.setup();
    const props = renderView({ isError: true });
    expect(screen.getByRole('alert')).toHaveTextContent('No se pudieron cargar los datos');
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(props.onRetry).toHaveBeenCalledOnce();
  });

  it('explains when no authorized programs are available', () => {
    renderView({ authorizedPrograms: [], routines: [], totalCount: 0 });

    expect(screen.getByText('No hay programas autorizados')).toBeInTheDocument();
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
  });
});
