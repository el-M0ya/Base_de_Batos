import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders, screen, within } from '../../test/test-utils';
import { MuscleGroupsView } from './MuscleGroupsView';

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
}));

vi.mock('../../shared/hooks/useMuscleGroups', () => ({
  useMuscleGroups: () => ({
    data: [{ id: 'group-1', name: 'Pecho', description: 'Músculos pectorales.' }],
    error: null,
    isLoading: false,
  }),
  useCreateMuscleGroup: () => ({ isPending: false, mutateAsync: mocks.create }),
  useUpdateMuscleGroup: () => ({ isPending: false, mutateAsync: mocks.update }),
  useDeleteMuscleGroup: () => ({ isPending: false, mutateAsync: mocks.remove }),
}));

describe('MuscleGroupsView', () => {
  it('lists the groups as cards', () => {
    renderWithProviders(<MuscleGroupsView />);

    const list = screen.getByRole('list', { name: 'Grupos musculares' });
    expect(within(list).getByText('Pecho')).toBeInTheDocument();
    expect(screen.getByText('1 grupo muscular')).toBeInTheDocument();
  });

  it('edits a group chosen from its card menu', async () => {
    mocks.update.mockResolvedValue({ id: 'group-1', name: 'Pecho', description: 'Pectorales.' });
    const { user } = renderWithProviders(<MuscleGroupsView />);

    await user.click(screen.getByRole('button', { name: 'Acciones de Pecho' }));
    await user.click(screen.getByRole('menuitem', { name: 'Editar' }));
    const description = screen.getByLabelText('Descripción');
    await user.clear(description);
    await user.type(description, 'Pectorales.');
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(mocks.update).toHaveBeenCalledWith({
      id: 'group-1',
      input: { name: 'Pecho', description: 'Pectorales.' },
    });
  });

  it('deletes a group after confirming from its card menu', async () => {
    mocks.remove.mockResolvedValue(undefined);
    const { user } = renderWithProviders(<MuscleGroupsView />);

    await user.click(screen.getByRole('button', { name: 'Acciones de Pecho' }));
    await user.click(screen.getByRole('menuitem', { name: 'Eliminar' }));
    const dialog = screen.getByRole('dialog', { name: 'Eliminar grupo muscular' });
    expect(dialog).toHaveTextContent('¿Seguro que deseas eliminar Pecho?');
    await user.click(within(dialog).getByRole('button', { name: 'Eliminar' }));

    expect(mocks.remove).toHaveBeenCalledWith('group-1');
  });
});
