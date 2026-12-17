import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { sessionStore } from '../../shared/auth/sessionStore';
import type { AuthenticatedUser } from '../../shared/types/roles';
import { renderWithQueryClient, screen, waitFor, within } from '../../test/test-utils';
import { exerciseApiMock, resetExerciseApiMock } from '../../shared/api/exerciseApi.mock';
import { ExercisesPage } from './ExercisesPage';

const session = vi.hoisted(() => ({ user: null as AuthenticatedUser | null }));

vi.mock('../../shared/auth/useAuth', () => ({ useAuth: () => session }));

const trainer: AuthenticatedUser = {
  id: 'user-trainer@forjafit.demo',
  email: 'trainer@forjafit.demo',
  role: 'trainer',
  capabilities: { can_generate: true, can_validate: false },
};

/**
 * Signs in for both the screen (`useAuth`) and the mock API (`sessionStore`).
 * The token must be a demo one, or `AuthProvider` drops the stored session.
 */
function signIn(user: AuthenticatedUser) {
  session.user = user;
  sessionStore.save(`demo:${user.email}`, user);
}

beforeEach(() => {
  resetExerciseApiMock();
});

afterEach(() => {
  sessionStore.clear();
  session.user = null;
});

describe('ExercisesPage (registering exercises against the mock API)', () => {
  it('lets a trainer register an exercise that then appears as their own', async () => {
    signIn(trainer);
    const { user } = renderWithQueryClient(<ExercisesPage />);
    await screen.findByText('Press de banca con barra');

    await user.click(screen.getByRole('button', { name: 'Nuevo ejercicio' }));
    const dialog = await screen.findByRole('dialog', { name: 'Nuevo ejercicio' });
    await user.type(within(dialog).getByLabelText('Nombre'), 'Sentadilla');
    await within(dialog).findByRole('option', { name: 'Piernas' });
    await user.selectOptions(within(dialog).getByLabelText('Grupo muscular'), '3');
    await user.selectOptions(within(dialog).getByLabelText('Tipo de ejercicio'), 'fuerza');
    await user.click(within(dialog).getByRole('button', { name: 'Registrar ejercicio' }));

    expect(await screen.findByText('Sentadilla')).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: 'Nuevo ejercicio' })).not.toBeInTheDocument();
    // The muscle group is the chip shown on the card.
    const card = screen.getByText('Sentadilla').closest('li');
    expect(card).not.toBeNull();
    expect(within(card as HTMLElement).getByText('Piernas')).toBeInTheDocument();
    expect(within(card as HTMLElement).getByText('Creado por ti')).toBeInTheDocument();
  });

  it('keeps the form open and names the existing exercise on a duplicate', async () => {
    signIn(trainer);
    const { user } = renderWithQueryClient(<ExercisesPage />);
    await screen.findByText('Press de banca con barra');

    await user.click(screen.getByRole('button', { name: 'Nuevo ejercicio' }));
    const dialog = await screen.findByRole('dialog', { name: 'Nuevo ejercicio' });
    await user.type(within(dialog).getByLabelText('Nombre'), 'press de banca con barra');
    await within(dialog).findByRole('option', { name: 'Pecho' });
    await user.selectOptions(within(dialog).getByLabelText('Grupo muscular'), '1');
    await user.selectOptions(within(dialog).getByLabelText('Tipo de ejercicio'), 'fuerza');
    await user.click(within(dialog).getByRole('button', { name: 'Registrar ejercicio' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Ya existe «Press de banca con barra» en ese grupo muscular.',
    );
  });

  it('does not offer registration to administrators', async () => {
    signIn({
      ...trainer,
      id: 'user-admin@forjafit.demo',
      email: 'admin@forjafit.demo',
      role: 'administrator',
    });
    renderWithQueryClient(<ExercisesPage />);
    await screen.findByText('Press de banca con barra');

    expect(screen.queryByRole('button', { name: 'Nuevo ejercicio' })).not.toBeInTheDocument();
  });
});

describe('ExercisesPage (deleting exercises against the mock API)', () => {
  const admin: AuthenticatedUser = {
    ...trainer,
    id: 'user-admin@forjafit.demo',
    email: 'admin@forjafit.demo',
    role: 'administrator',
  };

  it('deletes an unused exercise after the confirmation', async () => {
    signIn(trainer);
    await exerciseApiMock.create({
      name: 'Sentadilla',
      muscleGroupId: '3',
      exerciseType: 'fuerza',
    });
    signIn(admin);
    const { user } = renderWithQueryClient(<ExercisesPage />);

    await user.click(await screen.findByRole('button', { name: 'Eliminar Sentadilla' }));
    const dialog = await screen.findByRole('dialog', { name: 'Eliminar ejercicio' });
    await user.click(within(dialog).getByRole('button', { name: 'Eliminar' }));

    await waitFor(() => expect(screen.queryByText('Sentadilla')).not.toBeInTheDocument());
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('explains that an exercise used in routines cannot be deleted', async () => {
    signIn(admin);
    const { user } = renderWithQueryClient(<ExercisesPage />);

    await user.click(
      await screen.findByRole('button', { name: 'Eliminar Press de banca con barra' }),
    );
    const dialog = await screen.findByRole('dialog', { name: 'Eliminar ejercicio' });
    await user.click(within(dialog).getByRole('button', { name: 'Eliminar' }));

    expect(
      await screen.findByText('No puedes eliminar este ejercicio porque está usado en rutinas.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Press de banca con barra')).toBeInTheDocument();
  });
});
