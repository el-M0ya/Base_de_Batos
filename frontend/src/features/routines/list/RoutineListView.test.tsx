import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { RoutineSummary } from '../../../shared/types/routine';
import { RoutineListView } from './RoutineListView';

const programs = [
  { id: 7, name: 'Fuerza general' },
  { id: 12, name: 'Movilidad' },
];

const routines: RoutineSummary[] = [
  {
    id: 31,
    idWorkoutProgram: 7,
    idTrainerCreator: 4,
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
    expect(screen.getByText('Entrenamiento')).toBeInTheDocument();
    expect(screen.getByRole('table', { name: 'Tabla de rutinas' })).toBeInTheDocument();
    expect(screen.getByText('31')).toBeInTheDocument();
    expect(screen.getByText('4')).toBeInTheDocument();
    expect(screen.getByText('12/11/2025')).toHaveClass('date');
    expect(screen.getByText('Aprobada')).toBeInTheDocument();
    // Shared status badge: the icon square carries the color.
    expect(screen.getByText('Aprobada').parentElement?.querySelector('.square')).toHaveClass(
      'success',
    );
  });

  it('displays routines created by different trainers in the same program', () => {
    renderView({
      routines: [
        {
          id: 31,
          idWorkoutProgram: 7,
          idTrainerCreator: 4,
          creationDate: '2025-11-12',
          status: 'APPROVED',
        },
        {
          id: 32,
          idWorkoutProgram: 7,
          idTrainerCreator: 9,
          creationDate: '2025-11-13',
          status: 'PENDING_REVIEW',
        },
      ],
    });

    const table = screen.getByRole('table', { name: 'Tabla de rutinas' });
    const rows = within(table).getAllByRole('row').slice(1);
    expect(rows.map((row) => row.querySelectorAll('td')[1]?.textContent)).toEqual(['4', '9']);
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

  it('sorts routine rows by creation date using the shared table control', async () => {
    const user = userEvent.setup();
    renderView({
      routines: [
        {
          id: 33,
          idWorkoutProgram: 7,
          idTrainerCreator: 6,
          creationDate: '2025-11-14',
          status: 'DRAFT',
        },
        {
          id: 31,
          idWorkoutProgram: 7,
          idTrainerCreator: 4,
          creationDate: '2025-11-12',
          status: 'APPROVED',
        },
      ],
    });

    await user.click(screen.getByRole('button', { name: 'Ordenar Fecha de creación ascendente' }));

    const table = screen.getByRole('table', { name: 'Tabla de rutinas' });
    expect(
      within(table)
        .getAllByRole('row')
        .slice(1)
        .map((row) => within(row).getByRole('button').getAttribute('aria-label')),
    ).toEqual(['Ver detalle de la rutina 31', 'Ver detalle de la rutina 33']);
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

  it('shows a program column and an "all programs" option when no filter is set', () => {
    renderView({
      selectedProgramId: '',
      routines: [
        ...routines,
        {
          id: 40,
          idWorkoutProgram: 12,
          idTrainerCreator: 5,
          creationDate: '2025-11-20',
          status: 'DRAFT',
        },
      ],
    });

    expect(screen.getByRole('combobox', { name: 'Programa' })).toHaveDisplayValue(
      'Todos los programas',
    );
    const table = screen.getByRole('table', { name: 'Tabla de rutinas' });
    expect(within(table).getByRole('columnheader', { name: 'Programa' })).toBeInTheDocument();
    expect(within(table).getByText('Fuerza general')).toBeInTheDocument();
    expect(within(table).getByText('Movilidad')).toBeInTheDocument();
  });

  it('hides the program column once a program is chosen', () => {
    renderView();

    const table = screen.getByRole('table', { name: 'Tabla de rutinas' });
    expect(within(table).queryByRole('columnheader', { name: 'Programa' })).toBeNull();
  });

  it('shows a general empty state when no program has routines', () => {
    renderView({ selectedProgramId: '', routines: [] });
    expect(screen.getByText('No hay rutinas')).toBeInTheDocument();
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
