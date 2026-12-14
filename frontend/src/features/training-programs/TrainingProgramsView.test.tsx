import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders, screen, within } from '../../test/test-utils';
import { TrainingProgramsView } from './TrainingProgramsView';

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
}));

vi.mock('./api/useTrainingPrograms', () => ({
  useTrainingPrograms: () => ({
    data: [
      {
        id: 'program-1',
        name: 'Fuerza',
        objective: 'Mejorar la fuerza',
        muscleGroupIds: ['group-1'],
      },
    ],
    error: null,
    isLoading: false,
  }),
  useCreateTrainingProgram: () => ({ isPending: false, mutateAsync: mocks.create }),
  useUpdateTrainingProgram: () => ({ isPending: false, mutateAsync: mocks.update }),
  useDeleteTrainingProgram: () => ({ isPending: false, mutateAsync: mocks.remove }),
}));

vi.mock('../../shared/hooks/useMuscleGroups', () => ({
  useMuscleGroups: () => ({
    data: [{ id: 'group-1', name: 'Pecho', description: '' }],
    error: null,
    isLoading: false,
  }),
}));

describe('TrainingProgramsView', () => {
  it('lists the programs as cards with their muscle groups', () => {
    renderWithProviders(<TrainingProgramsView />);

    expect(screen.getByRole('list', { name: 'Programas de entrenamiento' })).toBeInTheDocument();
    const chips = screen.getByRole('list', { name: 'Grupos musculares de Fuerza' });
    expect(within(chips).getByText('Pecho')).toBeInTheDocument();
    expect(screen.getByText('1 programa')).toBeInTheDocument();
  });

  it('edits a program chosen from its card menu', async () => {
    mocks.update.mockResolvedValue(undefined);
    const { user } = renderWithProviders(<TrainingProgramsView />);

    await user.click(screen.getByRole('button', { name: 'Acciones de Fuerza' }));
    await user.click(screen.getByRole('menuitem', { name: 'Editar' }));
    const objective = screen.getByLabelText('Objetivo');
    await user.clear(objective);
    await user.type(objective, 'Ganar fuerza');
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(mocks.update).toHaveBeenCalledWith({
      id: 'program-1',
      input: { name: 'Fuerza', objective: 'Ganar fuerza', muscleGroupIds: ['group-1'] },
    });
  });

  it('deletes a program after confirming from its card menu', async () => {
    mocks.remove.mockResolvedValue(undefined);
    const { user } = renderWithProviders(<TrainingProgramsView />);

    await user.click(screen.getByRole('button', { name: 'Acciones de Fuerza' }));
    await user.click(screen.getByRole('menuitem', { name: 'Eliminar' }));
    const dialog = screen.getByRole('dialog', { name: 'Eliminar programa' });
    expect(dialog).toHaveTextContent('¿Seguro que deseas eliminar Fuerza?');
    await user.click(within(dialog).getByRole('button', { name: 'Eliminar' }));

    expect(mocks.remove).toHaveBeenCalledWith('program-1');
  });
});
