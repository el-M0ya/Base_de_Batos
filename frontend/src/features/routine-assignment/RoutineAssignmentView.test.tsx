import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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

/** Returns the assignment cards, in the order shown. */
async function cards(): Promise<HTMLElement[]> {
  const list = await screen.findByRole('list', { name: 'Lista de asignaciones' });
  return within(list).getAllByRole('listitem');
}

beforeEach(() => {
  resetRoutineAssignmentApiMock();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('RoutineAssignmentView: client card', () => {
  it('selects the first client and shows their enrolled programs as chips', async () => {
    renderWithQueryClient(<RoutineAssignmentView role="administrator" />);

    expect(await screen.findByLabelText('Cliente')).toHaveDisplayValue(
      'Carlos Mendieta · carlos@forjafit.demo',
    );
    const chips = await screen.findByRole('list', { name: 'Programas inscritos' });
    expect(within(chips).getByText('Hipertrofia general')).toBeInTheDocument();
  });

  it('says so when the client has no enrolled programs', async () => {
    const { user } = renderWithQueryClient(<RoutineAssignmentView role="administrator" />);
    await cards();

    await user.selectOptions(screen.getByLabelText('Cliente'), ELENA);

    expect(
      await screen.findByText('Este cliente no está inscrito en ningún programa.'),
    ).toBeInTheDocument();
  });

  it('shows an error when the clients cannot be loaded', async () => {
    vi.spyOn(routineAssignmentApiMock, 'getOptions').mockRejectedValueOnce(new Error('down'));

    renderWithQueryClient(<RoutineAssignmentView role="administrator" />);

    expect(await screen.findByText('No se pudieron cargar los clientes')).toBeInTheDocument();
  });
});

describe('RoutineAssignmentView: assignments', () => {
  it('lists the active assignments as cards with routine, program and period', async () => {
    renderWithQueryClient(<RoutineAssignmentView role="administrator" />);

    const [card] = await cards();
    if (card === undefined) throw new Error('No assignment card');
    expect(screen.getByText('Asignaciones vigentes (1)')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(card).toHaveTextContent('Hipertrofia de pierna');
    expect(within(card).getByText('#1009 · Hipertrofia general')).toHaveClass('subtitle');
    expect(within(card).getByText(/–/)).toHaveClass('note');
    // Approved is the normal case: no badge.
    expect(card).not.toHaveTextContent('Aprobada');
  });

  it("shows the chosen client's assignments, without the ended ones", async () => {
    const { user } = renderWithQueryClient(<RoutineAssignmentView role="administrator" />);
    await cards();

    await user.selectOptions(screen.getByLabelText('Cliente'), RODRIGO);

    // Sorted by routine number, not by the API's newest-first order.
    await waitFor(async () => expect(await cards()).toHaveLength(2));
    const [first, second] = await cards();
    expect(first).toHaveTextContent('Fuerza tren superior');
    expect(first).not.toHaveTextContent('Aprobada');
    expect(first).toHaveTextContent(/Desde/);
    expect(second).toHaveTextContent('Movilidad suave');
    expect(second).toHaveTextContent('Pendiente de revisión');
    expect(screen.queryByText('Fuerza máxima · fase 1')).not.toBeInTheDocument();
  });

  it('explains when the client has no active assignments', async () => {
    const { user } = renderWithQueryClient(<RoutineAssignmentView role="administrator" />);
    await cards();

    await user.selectOptions(screen.getByLabelText('Cliente'), ELENA);

    expect(
      await screen.findByText('Este cliente no tiene asignaciones vigentes.'),
    ).toBeInTheDocument();
  });

  it('shows an error and recovers when the administrator retries', async () => {
    vi.spyOn(routineAssignmentApiMock, 'listClientAssignments').mockRejectedValueOnce(
      new Error('down'),
    );
    const { user } = renderWithQueryClient(<RoutineAssignmentView role="administrator" />);

    expect(await screen.findByText('No se pudieron cargar las asignaciones')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(await cards()).toHaveLength(1);
  });

  it('still lists the assignments when the routines cannot be loaded', async () => {
    vi.spyOn(routineAssignmentApiMock, 'listRoutines').mockRejectedValue(new Error('404'));

    renderWithQueryClient(<RoutineAssignmentView role="administrator" />);

    const [card] = await cards();
    expect(card).toHaveTextContent('Rutina #1009');
    expect(card).not.toHaveTextContent('Hipertrofia general');
    expect(screen.getByText(/No se pudieron cargar las rutinas/)).toBeInTheDocument();
  });
});

/**
 * Shows Rodrigo's assignments, opens the dialog and picks a routine.
 *
 * @param user - Session from `renderWithQueryClient`.
 * @param routineId - Routine to pick.
 * @returns The open dialog.
 */
async function openDialogForRodrigo(
  user: ReturnType<typeof renderWithQueryClient>['user'],
  routineId: string,
): Promise<HTMLElement> {
  await cards();
  await user.selectOptions(screen.getByLabelText('Cliente'), RODRIGO);
  await waitFor(async () => expect(await cards()).toHaveLength(2));
  await user.click(screen.getByRole('button', { name: 'Asignar rutina' }));
  const dialog = await screen.findByRole('dialog', { name: 'Asignar rutina' });
  await user.selectOptions(await within(dialog).findByLabelText('Rutina'), routineId);
  return dialog;
}

describe('RoutineAssignmentView: assigning', () => {
  it('assigns the routine, confirms it and refreshes the list', async () => {
    const { user } = renderWithQueryClient(<RoutineAssignmentView role="administrator" />);
    const dialog = await openDialogForRodrigo(user, '1007');
    expect(within(dialog).getByText('Rodrigo Ramos · client@forjafit.demo')).toBeInTheDocument();
    expect(within(dialog).getByRole('status')).toHaveTextContent(
      'Inscripción activa en Fuerza de tren superior.',
    );

    await user.click(within(dialog).getByRole('button', { name: 'Asignar' }));

    expect(await screen.findByText('Rutina asignada correctamente.')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await waitFor(async () => expect(await cards()).toHaveLength(3));
  });

  it('explains that a future assignment appears once it starts', async () => {
    const { user } = renderWithQueryClient(<RoutineAssignmentView role="administrator" />);
    const dialog = await openDialogForRodrigo(user, '1007');
    const start = within(dialog).getByLabelText('Fecha de asignación');
    await user.clear(start);
    await user.type(start, '2099-01-01');

    await user.click(within(dialog).getByRole('button', { name: 'Asignar' }));

    expect(
      await screen.findByText(/aparecerá en la lista a partir de ese día/),
    ).toBeInTheDocument();
    expect(await cards()).toHaveLength(2);
  });

  it("shows the server's rejection when the client is not enrolled", async () => {
    const { user } = renderWithQueryClient(<RoutineAssignmentView role="administrator" />);
    // Routine 1009 belongs to Hipertrofia general, where Rodrigo is not enrolled.
    const dialog = await openDialogForRodrigo(user, '1009');
    expect(within(dialog).getByRole('status')).toHaveTextContent(/Sin inscripción/);

    await user.click(within(dialog).getByRole('button', { name: 'Asignar' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      /El cliente no está inscrito en el programa de esta rutina/,
    );
  });

  it('leaves duplicates to the server, even for an ended assignment', async () => {
    const { user } = renderWithQueryClient(<RoutineAssignmentView role="administrator" />);
    // Routine 998's assignment ended, so it is not listed, yet it cannot be assigned again.
    const dialog = await openDialogForRodrigo(user, '998');

    await user.click(within(dialog).getByRole('button', { name: 'Asignar' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      /Esta rutina ya se asignó a este cliente/,
    );
  });
});

describe('RoutineAssignmentView: trainer (#204)', () => {
  it("shows only the assignments of the trainer's programs", async () => {
    const { user } = renderWithQueryClient(<RoutineAssignmentView role="trainer" />);
    await cards();

    await user.selectOptions(screen.getByLabelText('Cliente'), RODRIGO);

    // Routine 1004 belongs to program-3, outside the demo trainer's programs.
    await waitFor(async () => expect(await cards()).toHaveLength(1));
    expect(screen.getByText('Fuerza tren superior')).toBeInTheDocument();
    expect(screen.queryByText('Movilidad suave')).not.toBeInTheDocument();
  });

  it("offers only the approved routines of the trainer's programs", async () => {
    const { user } = renderWithQueryClient(<RoutineAssignmentView role="trainer" />);
    await cards();

    await user.click(screen.getByRole('button', { name: 'Asignar rutina' }));
    const dialog = await screen.findByRole('dialog', { name: 'Asignar rutina' });
    const picker = await within(dialog).findByLabelText('Rutina');
    const offered = within(picker)
      .getAllByRole('option')
      .map((option) => option.getAttribute('value'))
      .filter((value) => value !== '');

    // 998 (rejected) and 1002 (replaced) are in program-1/2 but not approved.
    expect(offered.sort()).toEqual(['1001', '1007', '1009']);
    expect(within(within(dialog).getByLabelText('Programa')).getAllByRole('option')).toHaveLength(
      3,
    );
  });

  it('says so when the trainer has no approved routines', async () => {
    vi.spyOn(routineAssignmentApiMock, 'listRoutines').mockResolvedValue([]);
    const { user } = renderWithQueryClient(<RoutineAssignmentView role="trainer" />);
    await cards();

    await user.click(screen.getByRole('button', { name: 'Asignar rutina' }));

    expect(
      await screen.findByText('Aún no hay rutinas aprobadas en tus programas.'),
    ).toBeInTheDocument();
  });

  it('uses the training eyebrow, not the administration one', async () => {
    renderWithQueryClient(<RoutineAssignmentView role="trainer" />);

    expect(await screen.findByText('Entrenamiento')).toBeInTheDocument();
  });
});
