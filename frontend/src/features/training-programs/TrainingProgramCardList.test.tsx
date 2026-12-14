import { describe, expect, it, vi } from 'vitest';
import type { MuscleGroup } from '../../shared/types/muscleGroup';
import { renderWithProviders, screen, within } from '../../test/test-utils';
import type { TrainingProgram } from './api/types';
import {
  TrainingProgramCardList,
  type TrainingProgramCardListProps,
} from './TrainingProgramCardList';

const muscleGroups: MuscleGroup[] = [
  { id: 'group-1', name: 'Pecho', description: '' },
  { id: 'group-2', name: 'Espalda', description: '' },
];

const programs: TrainingProgram[] = [
  {
    id: 'program-2',
    name: 'Hipertrofia general',
    objective: 'Ganar masa muscular',
    muscleGroupIds: ['group-1', 'group-2'],
  },
  {
    id: 'program-1',
    name: 'Fuerza de tren superior',
    objective: 'Mejorar la fuerza',
    muscleGroupIds: ['group-1'],
  },
];

/** Renders the cards with spies for the actions. */
function renderList(props: Partial<TrainingProgramCardListProps> = {}) {
  const onEdit = vi.fn();
  const onDelete = vi.fn();
  const result = renderWithProviders(
    <TrainingProgramCardList
      programs={programs}
      muscleGroups={muscleGroups}
      isLoading={false}
      onEdit={onEdit}
      onDelete={onDelete}
      {...props}
    />,
  );
  return { onEdit, onDelete, ...result };
}

/** The card (list item) that shows the program with this name. */
function cardOf(name: string): HTMLElement {
  const card = screen.getByText(name).closest('li');
  if (!card) throw new Error(`No card for ${name}`);
  return card;
}

describe('TrainingProgramCardList', () => {
  it('shows one card per program, sorted by name, with the count and no table', () => {
    renderList();

    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    const list = screen.getByRole('list', { name: 'Programas de entrenamiento' });
    expect(
      within(list)
        .getAllByRole('listitem')
        .filter((item) => item.parentElement === list)
        .map((card) => card.querySelector('.title')?.textContent),
    ).toEqual(['Fuerza de tren superior', 'Hipertrofia general']);
    expect(screen.getByText('2 programas')).toBeInTheDocument();
  });

  it('shows the objective under the name and the muscle groups as green chips', () => {
    renderList();

    expect(screen.getByText('Hipertrofia general').nextElementSibling).toHaveTextContent(
      'Ganar masa muscular',
    );
    const chips = within(cardOf('Hipertrofia general')).getByRole('list', {
      name: 'Grupos musculares de Hipertrofia general',
    });
    expect(
      within(chips)
        .getAllByRole('listitem')
        .map((chip) => chip.textContent),
    ).toEqual(['Espalda', 'Pecho']);
  });

  it('shows the count in gray when the group names are not available', () => {
    renderList({ muscleGroups: [] });

    const card = cardOf('Hipertrofia general');
    expect(within(card).getByText('2 grupos musculares')).toHaveClass('note');
    expect(within(card).queryByRole('list')).not.toBeInTheDocument();
  });

  it('edits and deletes a program from its "⋯" menu', async () => {
    const { user, onEdit, onDelete } = renderList();

    await user.click(
      within(cardOf('Hipertrofia general')).getByRole('button', {
        name: 'Acciones de Hipertrofia general',
      }),
    );
    await user.click(screen.getByRole('menuitem', { name: 'Editar' }));
    expect(onEdit).toHaveBeenCalledWith(programs[0]);

    await user.click(screen.getByRole('button', { name: 'Acciones de Fuerza de tren superior' }));
    await user.click(screen.getByRole('menuitem', { name: 'Eliminar' }));
    expect(onDelete).toHaveBeenCalledWith(programs[1]);
  });

  it('shows a spinner on the first load and a message when there are no programs', () => {
    const { rerender } = renderList({ programs: [], isLoading: true });
    expect(screen.getByText('Cargando programas…')).toBeInTheDocument();

    rerender(
      <TrainingProgramCardList
        programs={[]}
        muscleGroups={[]}
        isLoading={false}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    expect(screen.getByText('Todavía no hay programas')).toBeInTheDocument();
  });
});
