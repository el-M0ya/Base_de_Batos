import { describe, expect, it, vi } from 'vitest';
import type { MuscleGroup } from '../../shared/types/muscleGroup';
import { renderWithProviders, screen, within } from '../../test/test-utils';
import { MuscleGroupCardList, type MuscleGroupCardListProps } from './MuscleGroupCardList';

const created = '2026-01-15T15:00:00.000Z';
/** The creation day as the cards write it (local time zone, Spanish). */
const shownDate = new Intl.DateTimeFormat('es', { dateStyle: 'medium' }).format(new Date(created));

const groups: MuscleGroup[] = [
  { id: 'group-2', name: 'Pecho', description: 'Músculos pectorales.', createdAt: created },
  { id: 'group-1', name: 'Espalda', description: '' },
];

/** Renders the cards with spies for the actions. */
function renderList(props: Partial<MuscleGroupCardListProps> = {}) {
  const onEdit = vi.fn();
  const onDelete = vi.fn();
  const result = renderWithProviders(
    <MuscleGroupCardList
      groups={groups}
      isLoading={false}
      onEdit={onEdit}
      onDelete={onDelete}
      {...props}
    />,
  );
  return { onEdit, onDelete, ...result };
}

/** The card (list item) that shows the group with this name. */
function cardOf(name: string): HTMLElement {
  const card = screen.getByText(name).closest('li');
  if (!card) throw new Error(`No card for ${name}`);
  return card;
}

describe('MuscleGroupCardList', () => {
  it('shows one card per group, sorted by name, with the count and no table', () => {
    renderList();

    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    const list = screen.getByRole('list', { name: 'Grupos musculares' });
    expect(
      within(list)
        .getAllByRole('listitem')
        .map((card) => card.querySelector('.title')?.textContent),
    ).toEqual(['Espalda', 'Pecho']);
    expect(screen.getByText('2 grupos musculares')).toBeInTheDocument();
  });

  it('shows the description under the name and the creation date in gray', () => {
    renderList();

    expect(screen.getByText('Pecho').nextElementSibling).toHaveTextContent('Músculos pectorales.');
    expect(within(cardOf('Pecho')).getByText(`Creado el ${shownDate}`)).toHaveClass('note');
  });

  it('leaves out an empty description and a missing date', () => {
    renderList();

    const card = cardOf('Espalda');
    expect(card.querySelector('.subtitle')).not.toBeInTheDocument();
    expect(card).not.toHaveTextContent('Creado');
  });

  it('edits and deletes a group from its "⋯" menu', async () => {
    const { user, onEdit, onDelete } = renderList();

    await user.click(within(cardOf('Pecho')).getByRole('button', { name: 'Acciones de Pecho' }));
    await user.click(screen.getByRole('menuitem', { name: 'Editar' }));
    expect(onEdit).toHaveBeenCalledWith(groups[0]);

    await user.click(screen.getByRole('button', { name: 'Acciones de Espalda' }));
    await user.click(screen.getByRole('menuitem', { name: 'Eliminar' }));
    expect(onDelete).toHaveBeenCalledWith(groups[1]);
  });

  it('shows a spinner on the first load and a message when there are no groups', () => {
    const { rerender } = renderList({ groups: [], isLoading: true });
    expect(screen.getByText('Cargando grupos musculares…')).toBeInTheDocument();

    rerender(
      <MuscleGroupCardList groups={[]} isLoading={false} onEdit={vi.fn()} onDelete={vi.fn()} />,
    );
    expect(screen.getByText('Todavía no hay grupos musculares')).toBeInTheDocument();
  });
});
