import { describe, expect, it, vi } from 'vitest';
import { formatDate } from '../../shared/i18n/formatDate';
import type { AuthenticatedUser } from '../../shared/types/roles';
import { renderWithProviders, screen, within } from '../../test/test-utils';
import type { Exercise } from '../../shared/types/exercise';
import { ExerciseCardList, type ExerciseCardListProps } from './ExerciseCardList';

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
}));

vi.mock('../../shared/auth/useAuth', () => ({
  useAuth: mocks.useAuth,
}));

const exercises: Exercise[] = [
  {
    id: 'exercise-1',
    name: 'Press de banca',
    description: 'Trabajo de fuerza.',
    exerciseType: 'fuerza',
    muscleGroupId: '1',
    muscleGroupName: 'Pecho',
    trainerId: '1',
    registrationDate: '2026-01-15',
  },
  {
    id: 'exercise-2',
    name: 'Remo',
    exerciseType: 'fuerza',
    muscleGroupId: '2',
    muscleGroupName: 'Espalda',
    trainerId: '2',
  },
];

const trainer = (id: string): AuthenticatedUser => ({
  id,
  email: `${id}@example.com`,
  role: 'trainer',
  capabilities: { can_generate: true, can_validate: false },
});

/** Renders the cards as `user`, with spies for the actions. */
function renderList(
  user: AuthenticatedUser | null = trainer('1'),
  props: Partial<Omit<ExerciseCardListProps, 'onUpdate'>> = {},
) {
  mocks.useAuth.mockReturnValue({ user });
  const onReclassify = vi.fn();
  const onUpdate = vi.fn();
  const onDelete = vi.fn();
  const result = renderWithProviders(
    <ExerciseCardList
      exercises={exercises}
      isLoading={false}
      creatorNames={new Map()}
      onReclassify={onReclassify}
      onUpdate={onUpdate}
      onDelete={onDelete}
      {...props}
    />,
  );
  return { onReclassify, onUpdate, onDelete, ...result };
}

/** The card (list item) that shows the exercise with this name. */
function cardOf(name: string): HTMLElement {
  const card = screen.getByText(name).closest('li');
  if (!card) throw new Error(`No card for ${name}`);
  return card;
}

describe('ExerciseCardList', () => {
  it('shows one card per exercise, in the given order, with the count and no table', () => {
    renderList();

    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    const list = screen.getByRole('list', { name: 'Ejercicios' });
    expect(
      within(list)
        .getAllByRole('listitem')
        .map((card) => card.querySelector('.title')?.textContent),
    ).toEqual(['Press de banca', 'Remo']);
    expect(screen.getByText('2 ejercicios')).toBeInTheDocument();
  });

  it('shows the creator, the labels with the muscle group and the date', () => {
    renderList();

    const card = cardOf('Press de banca');
    expect(within(card).getByText('Pecho')).toHaveClass('info');
    expect(within(card).getByText('Creado por ti')).toHaveClass('subtitle');
    expect(within(card).getByText('Fuerza').querySelector('.dot')).toHaveClass('fuerza');
    expect(within(card).getByText(`Registrado el ${formatDate('2026-01-15')}`)).toHaveClass('note');
    expect(cardOf('Remo')).not.toHaveTextContent('Registrado');
  });

  it('names other trainers, with a fallback until the names arrive', () => {
    const { unmount } = renderList();
    expect(within(cardOf('Remo')).getByText('Creado por Entrenador #2')).toBeVisible();
    unmount();

    renderList(trainer('1'), { creatorNames: new Map([[2, 'Ana Lorente']]) });
    expect(within(cardOf('Remo')).getByText('Creado por Ana Lorente')).toBeVisible();
  });

  it('lets the creating trainer reclassify with the card button', async () => {
    const { user, onReclassify } = renderList(trainer('1'));

    expect(within(cardOf('Remo')).queryByRole('button')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Reclasificar Press de banca' }));

    expect(onReclassify).toHaveBeenCalledWith(exercises[0]);
  });

  it.each([
    ['another trainer', trainer('3')],
    ['an administrator', { ...trainer('1'), role: 'administrator' } as AuthenticatedUser],
    ['a client', { ...trainer('1'), role: 'client' } as AuthenticatedUser],
    ['an unauthenticated user', null],
  ])('offers no reclassify button to %s', (_description, user) => {
    renderList(user);

    expect(screen.queryByRole('button', { name: /^Reclasificar/ })).not.toBeInTheDocument();
  });

  it('lets administrators delete any exercise with the card button', async () => {
    const admin = { ...trainer('1'), role: 'administrator' } as AuthenticatedUser;
    const { user, onDelete } = renderList(admin);

    expect(within(cardOf('Press de banca')).getByRole('button')).toHaveAccessibleName(
      'Eliminar Press de banca',
    );
    await user.click(screen.getByRole('button', { name: 'Eliminar Remo' }));

    expect(onDelete).toHaveBeenCalledWith(exercises[1]);
  });

  it('offers no delete button to trainers', () => {
    renderList(trainer('1'));

    expect(screen.queryByRole('button', { name: /^Eliminar/ })).not.toBeInTheDocument();
  });

  it('shows a spinner on the first load and a message when there are no exercises', () => {
    const { unmount } = renderList(trainer('1'), { exercises: [], isLoading: true });
    expect(screen.getByText('Cargando ejercicios…')).toBeInTheDocument();
    unmount();

    renderList(trainer('1'), { exercises: [] });
    expect(screen.getByText('Todavía no hay ejercicios')).toBeInTheDocument();
  });
});
