import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../../shared/api/apiError';
import { formatDate } from '../../../shared/i18n/formatDate';
import { renderWithQueryClient, screen, waitFor, within } from '../../../test/test-utils';
import { programAccessApiMock, resetProgramAccessApiMock } from '../api/programAccessApi.mock';
import { EnrollmentsView } from './EnrollmentsView';

// Real hooks against the in-memory API (VITE_API_MODE is not "real" in tests).
// Clients sorted by name: Carlos Mendieta (selected first), Elena Valdés, Rodrigo Ramos.
const RODRIGO = 'user-client@forjafit.demo';
const ELENA = 'client-3';

/** Returns the enrollment cards, in the order shown. */
async function cards(): Promise<HTMLElement[]> {
  const list = await screen.findByRole('list', { name: 'Lista de inscripciones' });
  return within(list).getAllByRole('listitem');
}

beforeEach(() => {
  resetProgramAccessApiMock();
});

describe('EnrollmentsView: list', () => {
  it('selects the first client and lists their enrollments as cards, never a table', async () => {
    renderWithQueryClient(<EnrollmentsView role="administrator" />);

    const [card] = await cards();
    expect(screen.getByLabelText('Cliente')).toHaveDisplayValue(
      'Carlos Mendieta · carlos@forjafit.demo',
    );
    expect(screen.getByText('1 inscripción')).toBeInTheDocument();
    expect(card).toHaveTextContent('Hipertrofia general');
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('shows the enrollment date in gray, without the old program label', async () => {
    renderWithQueryClient(<EnrollmentsView role="administrator" />);

    const [card] = await cards();
    if (card === undefined) throw new Error('No enrollment card');
    expect(within(card).getByText(`Inscripción: ${formatDate('2026-09-10')}`)).toHaveClass('note');
    expect(card).not.toHaveTextContent('Programa');
  });

  it("shows the chosen client's enrollments, sorted by program", async () => {
    const { user } = renderWithQueryClient(<EnrollmentsView role="administrator" />);
    await cards();

    await user.selectOptions(screen.getByLabelText('Cliente'), RODRIGO);

    // Sorted by program name, not by the API's newest-first order.
    await waitFor(async () => expect(await cards()).toHaveLength(2));
    const [first, second] = await cards();
    expect(first).toHaveTextContent('Fuerza de tren superior');
    expect(second).toHaveTextContent('Movilidad y recuperación');
  });

  it('explains when the client has no enrollments', async () => {
    const { user } = renderWithQueryClient(<EnrollmentsView role="administrator" />);
    await cards();

    await user.selectOptions(screen.getByLabelText('Cliente'), ELENA);

    expect(
      await screen.findByText('Este cliente aún no tiene inscripciones registradas.'),
    ).toBeInTheDocument();
  });

  it('shows an error and recovers when the administrator retries', async () => {
    vi.spyOn(programAccessApiMock, 'listClientEnrollments').mockRejectedValueOnce(
      new Error('down'),
    );
    const { user } = renderWithQueryClient(<EnrollmentsView role="administrator" />);

    expect(await screen.findByText('No se pudieron cargar las inscripciones')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(await cards()).toHaveLength(1);
  });
});

describe('EnrollmentsView: enrolling', () => {
  it('enrolls the selected client and refreshes the list', async () => {
    const { user } = renderWithQueryClient(<EnrollmentsView role="administrator" />);
    await cards();
    await user.selectOptions(screen.getByLabelText('Cliente'), ELENA);
    await screen.findByText('Este cliente aún no tiene inscripciones registradas.');

    await user.click(screen.getByRole('button', { name: 'Inscribir en programa' }));
    const dialog = await screen.findByRole('dialog', { name: 'Inscribir en programa' });
    expect(within(dialog).getByText('Elena Valdés')).toBeInTheDocument();
    await user.selectOptions(await within(dialog).findByLabelText('Programa'), 'program-4');
    await user.click(within(dialog).getByRole('button', { name: 'Inscribir' }));

    expect(await screen.findByText('Inscripción registrada.')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(await cards()).toHaveLength(1);
  });

  it('only offers the programs the client is not in yet', async () => {
    const { user } = renderWithQueryClient(<EnrollmentsView role="administrator" />);
    await cards();
    await user.selectOptions(screen.getByLabelText('Cliente'), RODRIGO);
    await waitFor(async () => expect(await cards()).toHaveLength(2));

    await user.click(screen.getByRole('button', { name: 'Inscribir en programa' }));
    const dialog = await screen.findByRole('dialog');
    const programs = await within(dialog).findByLabelText('Programa');

    expect(
      within(programs)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual(['Selecciona un programa', 'Hipertrofia general', 'Resistencia cardiovascular']);
  });

  it('says so when the client is already in every program', async () => {
    for (const programId of ['program-1', 'program-3', 'program-4']) {
      await programAccessApiMock.createEnrollment({
        clientId: 'client-2',
        programId,
        enrollmentDate: '2026-11-01',
      });
    }
    const { user } = renderWithQueryClient(<EnrollmentsView role="administrator" />);
    await waitFor(async () => expect(await cards()).toHaveLength(4));

    await user.click(screen.getByRole('button', { name: 'Inscribir en programa' }));

    expect(
      await screen.findByText('Este cliente ya está inscrito en todos los programas.'),
    ).toBeInTheDocument();
  });

  it('shows the duplicate error the server returns', async () => {
    vi.spyOn(programAccessApiMock, 'createEnrollment').mockRejectedValueOnce(
      new ApiError(409, 'Duplicate', 'DUPLICATE'),
    );
    const { user } = renderWithQueryClient(<EnrollmentsView role="administrator" />);
    await cards();

    await user.click(screen.getByRole('button', { name: 'Inscribir en programa' }));
    const dialog = await screen.findByRole('dialog');
    await user.selectOptions(await within(dialog).findByLabelText('Programa'), 'program-1');
    await user.click(within(dialog).getByRole('button', { name: 'Inscribir' }));

    expect(
      await within(dialog).findByText('Este cliente ya está inscrito en este programa.'),
    ).toBeInTheDocument();
  });
});

describe('EnrollmentsView: trainer (#204)', () => {
  it("lists and offers only the trainer's programs", async () => {
    const { user } = renderWithQueryClient(<EnrollmentsView role="trainer" />);
    await cards();
    await user.selectOptions(screen.getByLabelText('Cliente'), RODRIGO);

    // Rodrigo is also enrolled in program-3, outside the demo trainer's programs.
    await waitFor(async () => expect(await cards()).toHaveLength(1));
    await user.click(screen.getByRole('button', { name: 'Inscribir en programa' }));
    const dialog = await screen.findByRole('dialog');
    const programs = await within(dialog).findByLabelText('Programa');

    expect(
      within(programs)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual(['Selecciona un programa', 'Hipertrofia general']);
  });

  it("says so when the client is already in every one of the trainer's programs", async () => {
    await programAccessApiMock.createEnrollment({
      clientId: 'client-2',
      programId: 'program-1',
      enrollmentDate: '2026-11-01',
    });
    const { user } = renderWithQueryClient(<EnrollmentsView role="trainer" />);
    await waitFor(async () => expect(await cards()).toHaveLength(2));

    await user.click(screen.getByRole('button', { name: 'Inscribir en programa' }));

    expect(
      await screen.findByText('Este cliente ya está inscrito en todos tus programas.'),
    ).toBeInTheDocument();
  });

  it('tells a trainer without authorized programs to ask an administrator', async () => {
    const options = await programAccessApiMock.getEnrollmentOptions('trainer');
    vi.spyOn(programAccessApiMock, 'getEnrollmentOptions').mockResolvedValue({
      ...options,
      programs: [],
    });
    const { user } = renderWithQueryClient(<EnrollmentsView role="trainer" />);
    await screen.findByLabelText('Cliente');

    await user.click(screen.getByRole('button', { name: 'Inscribir en programa' }));

    expect(
      await screen.findByText(
        'No tienes programas autorizados. Pide a un administrador que te autorice en uno.',
      ),
    ).toBeInTheDocument();
  });
});
