import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubMatchMedia } from '../../test/matchMedia';
import { renderWithQueryClient, screen, waitFor, within } from '../../test/test-utils';
import {
  resetRoutineAssignmentApiMock,
  routineAssignmentApiMock,
} from './api/routineAssignmentApi.mock';
import { RoutineAssignmentView } from './RoutineAssignmentView';

// Real hooks against the in-memory API (VITE_API_MODE is not "real" in tests).
// Clients sorted by name: Carlos Mendieta (selected first), Elena Valdés, Rodrigo Ramos.
const RODRIGO = 'user-client@forjafit.demo';
const ELENA = 'client-3';

/** Returns the data rows of the assignment table, without the header row. */
async function dataRows(): Promise<HTMLElement[]> {
  const table = await screen.findByRole('table', { name: 'Tabla de asignaciones' });
  return within(table).getAllByRole('row').slice(1);
}

beforeEach(() => {
  resetRoutineAssignmentApiMock();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('RoutineAssignmentView: client card', () => {
  it('selects the first client and shows their enrolled programs as chips', async () => {
    renderWithQueryClient(<RoutineAssignmentView />);

    expect(await screen.findByLabelText('Cliente')).toHaveDisplayValue(
      'Carlos Mendieta · carlos@forjafit.demo',
    );
    const chips = await screen.findByRole('list', { name: 'Programas inscritos' });
    expect(within(chips).getByText('Hipertrofia general')).toBeInTheDocument();
  });

  it('says so when the client has no enrolled programs', async () => {
    const { user } = renderWithQueryClient(<RoutineAssignmentView />);
    await dataRows();

    await user.selectOptions(screen.getByLabelText('Cliente'), ELENA);

    expect(
      await screen.findByText('Este cliente no está inscrito en ningún programa.'),
    ).toBeInTheDocument();
  });

  it('shows an error when the clients cannot be loaded', async () => {
    vi.spyOn(routineAssignmentApiMock, 'getOptions').mockRejectedValueOnce(new Error('down'));

    renderWithQueryClient(<RoutineAssignmentView />);

    expect(await screen.findByText('No se pudieron cargar los clientes')).toBeInTheDocument();
  });
});

describe('RoutineAssignmentView: assignments', () => {
  it('lists the active assignments with routine, program, status and period', async () => {
    renderWithQueryClient(<RoutineAssignmentView />);

    const [row] = await dataRows();
    expect(screen.getByText('Asignaciones vigentes (1)')).toBeInTheDocument();
    expect(row).toHaveTextContent('Rutina #1009');
    expect(row).toHaveTextContent('Hipertrofia general');
    expect(row).toHaveTextContent('Aprobada');
    expect(row).toHaveTextContent(/–/);
  });

  it("shows the chosen client's assignments, without the ended ones", async () => {
    const { user } = renderWithQueryClient(<RoutineAssignmentView />);
    await dataRows();

    await user.selectOptions(screen.getByLabelText('Cliente'), RODRIGO);

    // DataTable sorts by its first column (Rutina), numerically.
    await waitFor(async () => expect(await dataRows()).toHaveLength(2));
    const [first, second] = await dataRows();
    expect(first).toHaveTextContent('Rutina #1001');
    expect(first).toHaveTextContent('Aprobada');
    expect(first).toHaveTextContent(/Desde/);
    expect(second).toHaveTextContent('Rutina #1004');
    expect(second).toHaveTextContent('Pendiente de revisión');
    expect(screen.queryByText('Rutina #998')).not.toBeInTheDocument();
  });

  it('explains when the client has no active assignments', async () => {
    const { user } = renderWithQueryClient(<RoutineAssignmentView />);
    await dataRows();

    await user.selectOptions(screen.getByLabelText('Cliente'), ELENA);

    expect(
      await screen.findByText('Este cliente no tiene asignaciones vigentes.'),
    ).toBeInTheDocument();
  });

  it('shows an error and recovers when the administrator retries', async () => {
    vi.spyOn(routineAssignmentApiMock, 'listClientAssignments').mockRejectedValueOnce(
      new Error('down'),
    );
    const { user } = renderWithQueryClient(<RoutineAssignmentView />);

    expect(await screen.findByText('No se pudieron cargar las asignaciones')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(await dataRows()).toHaveLength(1);
  });

  it('still lists the assignments when the routines cannot be loaded', async () => {
    vi.spyOn(routineAssignmentApiMock, 'listRoutines').mockRejectedValue(new Error('404'));

    renderWithQueryClient(<RoutineAssignmentView />);

    const [row] = await dataRows();
    expect(row).toHaveTextContent('Rutina #1009');
    expect(row).not.toHaveTextContent('Aprobada');
    expect(screen.getByText(/No se pudieron cargar las rutinas/)).toBeInTheDocument();
  });
});

describe('RoutineAssignmentView: phone layout', () => {
  let restoreMatchMedia: () => void = () => undefined;

  beforeEach(() => {
    restoreMatchMedia = stubMatchMedia(true);
  });

  afterEach(() => {
    restoreMatchMedia();
  });

  it('shows one card per assignment instead of the table', async () => {
    renderWithQueryClient(<RoutineAssignmentView />);

    const list = await screen.findByRole('list', { name: 'Lista de asignaciones' });
    expect(screen.getByText('Asignaciones vigentes (1)')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(within(list).getByText('Rutina #1009')).toBeInTheDocument();
    expect(within(list).getByText('Aprobada')).toBeInTheDocument();
  });
});
