import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithQueryClient, screen, waitFor, within } from '../../../test/test-utils';
import { programAccessApiMock, resetProgramAccessApiMock } from '../api/programAccessApi.mock';
import { AuthorizationsView } from './AuthorizationsView';

// Real hooks against the in-memory API (VITE_API_MODE is not "real" in tests).
const CHIEF = 'user-chief@forjafit.demo';
const TRAINER = 'user-trainer@forjafit.demo';

/**
 * Returns the authorization cards, in the order shown.
 *
 * @remarks
 * Only the list's own items: each card holds a nested list of permission chips.
 */
async function cards(): Promise<HTMLElement[]> {
  const list = await screen.findByRole('list', { name: 'Lista de autorizaciones' });
  return within(list)
    .getAllByRole('listitem')
    .filter((item) => item.parentElement === list);
}

/** Returns the card at `index`, failing the test if it is missing. */
async function cardAt(index: number): Promise<HTMLElement> {
  const card = (await cards())[index];
  if (card === undefined) throw new Error(`No card at ${index}`);
  return card;
}

/** Accessible name of the first card's "⋯" menu (sorted by trainer, Ana Lorente comes first). */
const FIRST_ROW_MENU = 'Acciones de la autorización de Ana Lorente en Fuerza de tren superior';

beforeEach(() => {
  resetProgramAccessApiMock();
});

describe('AuthorizationsView: list', () => {
  it('lists every authorization as a card with names, permissions and validity', async () => {
    renderWithQueryClient(<AuthorizationsView />);

    expect(await cards()).toHaveLength(5);
    expect(screen.getByText('5 autorizaciones')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    const first = await cardAt(0);
    // Sorted by trainer name: Ana Lorente's program-1 authorization comes first.
    expect(within(first).getByText('Ana Lorente')).toBeInTheDocument();
    expect(within(first).getByText('Generar')).toBeInTheDocument();
    expect(within(first).getByText('Validar')).toBeInTheDocument();
    expect(within(first).getByText('Fuerza de tren superior')).toHaveClass('subtitle');
    expect(within(first).getByText('1 sept 2026 – 31 ago 2027')).toHaveClass('note');
    // An authorization without an end date reads "Desde …".
    expect(screen.getByText(/^Desde 1 sept 2026$/)).toHaveClass('note');
  });

  it('filters by trainer and program, and explains an empty result', async () => {
    const { user } = renderWithQueryClient(<AuthorizationsView />);
    await cards();

    await user.selectOptions(screen.getByLabelText('Entrenador'), TRAINER);
    // The previous list stays visible while the filtered one loads.
    await waitFor(async () => expect(await cards()).toHaveLength(2));

    await user.selectOptions(screen.getByLabelText('Programa'), 'program-3');
    expect(
      await screen.findByText('No hay autorizaciones para los filtros seleccionados.'),
    ).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Entrenador'), '');
    await user.selectOptions(screen.getByLabelText('Programa'), '');
    await waitFor(async () => expect(await cards()).toHaveLength(5));
  });

  it('shows an error and recovers when the administrator retries', async () => {
    vi.spyOn(programAccessApiMock, 'listAuthorizations').mockRejectedValueOnce(new Error('down'));
    const { user } = renderWithQueryClient(<AuthorizationsView />);

    expect(await screen.findByText('No se pudieron cargar las autorizaciones')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(await cards()).toHaveLength(5);
  });
});

describe('AuthorizationsView: changes', () => {
  it('creates an authorization and refreshes the list', async () => {
    const { user } = renderWithQueryClient(<AuthorizationsView />);
    await cards();

    await user.click(screen.getByRole('button', { name: 'Nueva autorización' }));
    const dialog = await screen.findByRole('dialog', { name: 'Nueva autorización' });
    await user.selectOptions(await within(dialog).findByLabelText('Entrenador'), CHIEF);
    await user.selectOptions(within(dialog).getByLabelText('Programa'), 'program-2');
    await user.click(within(dialog).getByRole('checkbox', { name: 'Validar' }));
    await user.click(within(dialog).getByRole('button', { name: 'Guardar' }));

    expect(await screen.findByText('Autorización creada.')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(await cards()).toHaveLength(6);
  });

  it('shows the duplicate error inside the dialog', async () => {
    const { user } = renderWithQueryClient(<AuthorizationsView />);
    await cards();

    await user.click(screen.getByRole('button', { name: 'Nueva autorización' }));
    const dialog = await screen.findByRole('dialog');
    await user.selectOptions(await within(dialog).findByLabelText('Entrenador'), CHIEF);
    await user.selectOptions(within(dialog).getByLabelText('Programa'), 'program-1');
    await user.click(within(dialog).getByRole('checkbox', { name: 'Generar' }));
    await user.click(within(dialog).getByRole('button', { name: 'Guardar' }));

    expect(
      await within(dialog).findByText(
        /Este entrenador ya tiene una autorización para este programa/,
      ),
    ).toBeInTheDocument();
  });

  it('edits the permissions of an authorization', async () => {
    const { user } = renderWithQueryClient(<AuthorizationsView />);
    await cards();

    await user.click(screen.getByRole('button', { name: FIRST_ROW_MENU }));
    await user.click(screen.getByRole('menuitem', { name: 'Editar' }));
    const dialog = await screen.findByRole('dialog', { name: 'Editar autorización' });
    expect(within(dialog).getByText('Ana Lorente')).toBeInTheDocument();
    expect(within(dialog).queryByLabelText('Entrenador')).not.toBeInTheDocument();
    await user.click(within(dialog).getByRole('checkbox', { name: 'Generar' }));
    await user.click(within(dialog).getByRole('button', { name: 'Guardar' }));

    expect(await screen.findByText('Autorización actualizada.')).toBeInTheDocument();
    const first = await cardAt(0);
    expect(within(first).queryByText('Generar')).not.toBeInTheDocument();
    expect(within(first).getByText('Validar')).toBeInTheDocument();
  });

  it('deletes an authorization after confirmation', async () => {
    const { user } = renderWithQueryClient(<AuthorizationsView />);
    await cards();

    await user.click(screen.getByRole('button', { name: FIRST_ROW_MENU }));
    await user.click(screen.getByRole('menuitem', { name: 'Eliminar' }));
    const dialog = await screen.findByRole('dialog', { name: 'Eliminar autorización' });
    expect(
      within(dialog).getByText(
        '¿Seguro que deseas eliminar la autorización de Ana Lorente en Fuerza de tren superior?',
      ),
    ).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Eliminar' }));

    expect(await screen.findByText('Autorización eliminada.')).toBeInTheDocument();
    expect(await cards()).toHaveLength(4);
  });
});
