import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../../shared/api/apiError';
import { stubMatchMedia } from '../../../test/matchMedia';
import { renderWithQueryClient, screen, waitFor, within } from '../../../test/test-utils';
import { programAccessApiMock, resetProgramAccessApiMock } from '../api/programAccessApi.mock';
import { EnrollmentsView } from './EnrollmentsView';

// Real hooks against the in-memory API (VITE_API_MODE is not "real" in tests).
// Clients sorted by name: Carlos Mendieta (selected first), Elena Valdés, Rodrigo Ramos.
const RODRIGO = 'user-client@forjafit.demo';
const ELENA = 'client-3';

/** Returns the data rows of the enrollment table, without the header row. */
async function dataRows(): Promise<HTMLElement[]> {
  const table = await screen.findByRole('table', { name: 'Tabla de inscripciones' });
  return within(table).getAllByRole('row').slice(1);
}

beforeEach(() => {
  resetProgramAccessApiMock();
});

describe('EnrollmentsView: list', () => {
  it('selects the first client and lists their enrollments', async () => {
    renderWithQueryClient(<EnrollmentsView />);

    expect(await dataRows()).toHaveLength(1);
    expect(screen.getByLabelText('Cliente')).toHaveDisplayValue(
      'Carlos Mendieta · carlos@forjafit.demo',
    );
    expect(screen.getByText('Hipertrofia general')).toBeInTheDocument();
  });

  it("shows the chosen client's enrollments, sorted by program", async () => {
    const { user } = renderWithQueryClient(<EnrollmentsView />);
    await dataRows();

    await user.selectOptions(screen.getByLabelText('Cliente'), RODRIGO);

    // DataTable sorts by its first column (Programa) unless the admin clicks another header.
    await waitFor(async () => expect(await dataRows()).toHaveLength(2));
    const [first, second] = await dataRows();
    expect(first).toHaveTextContent('Fuerza de tren superior');
    expect(second).toHaveTextContent('Movilidad y recuperación');
  });

  it('explains when the client has no enrollments', async () => {
    const { user } = renderWithQueryClient(<EnrollmentsView />);
    await dataRows();

    await user.selectOptions(screen.getByLabelText('Cliente'), ELENA);

    expect(
      await screen.findByText('Este cliente aún no tiene inscripciones registradas.'),
    ).toBeInTheDocument();
  });

  it('shows an error and recovers when the administrator retries', async () => {
    vi.spyOn(programAccessApiMock, 'listClientEnrollments').mockRejectedValueOnce(
      new Error('down'),
    );
    const { user } = renderWithQueryClient(<EnrollmentsView />);

    expect(await screen.findByText('No se pudieron cargar las inscripciones')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(await dataRows()).toHaveLength(1);
  });
});

describe('EnrollmentsView: enrolling', () => {
  it('enrolls the selected client and refreshes the list', async () => {
    const { user } = renderWithQueryClient(<EnrollmentsView />);
    await dataRows();
    await user.selectOptions(screen.getByLabelText('Cliente'), ELENA);
    await screen.findByText('Este cliente aún no tiene inscripciones registradas.');

    await user.click(screen.getByRole('button', { name: 'Inscribir en programa' }));
    const dialog = await screen.findByRole('dialog', { name: 'Inscribir en programa' });
    expect(within(dialog).getByText('Elena Valdés')).toBeInTheDocument();
    await user.selectOptions(await within(dialog).findByLabelText('Programa'), 'program-4');
    await user.click(within(dialog).getByRole('button', { name: 'Inscribir' }));

    expect(await screen.findByText('Inscripción registrada.')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(await dataRows()).toHaveLength(1);
  });

  it('only offers the programs the client is not in yet', async () => {
    const { user } = renderWithQueryClient(<EnrollmentsView />);
    await dataRows();
    await user.selectOptions(screen.getByLabelText('Cliente'), RODRIGO);
    await waitFor(async () => expect(await dataRows()).toHaveLength(2));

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
    const { user } = renderWithQueryClient(<EnrollmentsView />);
    await waitFor(async () => expect(await dataRows()).toHaveLength(4));

    await user.click(screen.getByRole('button', { name: 'Inscribir en programa' }));

    expect(
      await screen.findByText('Este cliente ya está inscrito en todos los programas.'),
    ).toBeInTheDocument();
  });

  it('shows the duplicate error the server returns', async () => {
    vi.spyOn(programAccessApiMock, 'createEnrollment').mockRejectedValueOnce(
      new ApiError(409, 'Duplicate', 'DUPLICATE'),
    );
    const { user } = renderWithQueryClient(<EnrollmentsView />);
    await dataRows();

    await user.click(screen.getByRole('button', { name: 'Inscribir en programa' }));
    const dialog = await screen.findByRole('dialog');
    await user.selectOptions(await within(dialog).findByLabelText('Programa'), 'program-1');
    await user.click(within(dialog).getByRole('button', { name: 'Inscribir' }));

    expect(
      await within(dialog).findByText('Este cliente ya está inscrito en este programa.'),
    ).toBeInTheDocument();
  });
});

describe('EnrollmentsView: phone layout', () => {
  let restoreMatchMedia: () => void = () => undefined;

  beforeEach(() => {
    restoreMatchMedia = stubMatchMedia(true);
  });

  afterEach(() => {
    restoreMatchMedia();
  });

  it('shows one card per enrollment instead of the table', async () => {
    renderWithQueryClient(<EnrollmentsView />);

    const list = await screen.findByRole('list', { name: 'Lista de inscripciones' });
    expect(screen.getByText('1 inscripción')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(within(list).getByText('Hipertrofia general')).toBeInTheDocument();
  });
});
