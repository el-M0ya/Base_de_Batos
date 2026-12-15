import { describe, expect, it, vi } from 'vitest';
import type { Site } from '../../shared/types/site';
import { renderWithProviders, screen, within } from '../../test/test-utils';
import { SiteCardList, type SiteCardListProps } from './SiteCardList';

const sites: Site[] = [
  { id: 'site-2', name: 'Sede Norte', address: 'Calle 5' },
  { id: 'site-1', name: 'Sede Centro', address: 'Calle 23', registrationDate: '2026-01-15' },
];

/** Renders the cards with spies for the actions. */
function renderList(props: Partial<SiteCardListProps> = {}) {
  const onEdit = vi.fn();
  const onDelete = vi.fn();
  const result = renderWithProviders(
    <SiteCardList sites={sites} isLoading={false} onEdit={onEdit} onDelete={onDelete} {...props} />,
  );
  return { onEdit, onDelete, ...result };
}

/** The card (list item) that shows the site with this name. */
function cardOf(name: string): HTMLElement {
  const card = screen.getByText(name).closest('li');
  if (!card) throw new Error(`No card for ${name}`);
  return card;
}

describe('SiteCardList', () => {
  it('shows one card per site, sorted by name, with the count and no table', () => {
    renderList();

    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    const cards = within(screen.getByRole('list', { name: 'Sedes' })).getAllByRole('listitem');
    expect(cards.map((card) => card.querySelector('.title')?.textContent)).toEqual([
      'Sede Centro',
      'Sede Norte',
    ]);
    expect(screen.getByText('2 sedes')).toBeInTheDocument();
  });

  it('shows the address under the name and the registration date in gray', () => {
    renderList();

    expect(screen.getByText('Sede Centro').nextElementSibling).toHaveTextContent('Calle 23');
    // UTC-safe: a `YYYY-MM-DD` day never shows as the previous one.
    expect(within(cardOf('Sede Centro')).getByText('Registrada el 15 ene 2026')).toHaveClass(
      'note',
    );
  });

  it('leaves out the date when the site has none', () => {
    renderList();

    expect(cardOf('Sede Norte')).not.toHaveTextContent('Registrada');
  });

  it('edits and deletes a site from its "⋯" menu', async () => {
    const { user, onEdit, onDelete } = renderList();

    await user.click(
      within(cardOf('Sede Norte')).getByRole('button', { name: 'Acciones de Sede Norte' }),
    );
    await user.click(screen.getByRole('menuitem', { name: 'Editar' }));
    expect(onEdit).toHaveBeenCalledWith(sites[0]);

    await user.click(screen.getByRole('button', { name: 'Acciones de Sede Centro' }));
    await user.click(screen.getByRole('menuitem', { name: 'Eliminar' }));
    expect(onDelete).toHaveBeenCalledWith(sites[1]);
  });

  it('shows a spinner on the first load and a message when there are no sites', () => {
    const { rerender } = renderList({ sites: [], isLoading: true });
    expect(screen.getByText('Cargando sedes…')).toBeInTheDocument();

    rerender(<SiteCardList sites={[]} isLoading={false} onEdit={vi.fn()} onDelete={vi.fn()} />);
    expect(screen.getByText('Todavía no hay sedes')).toBeInTheDocument();
  });
});
