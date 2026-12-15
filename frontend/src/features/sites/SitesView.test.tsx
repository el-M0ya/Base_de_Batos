import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders, screen, within } from '../../test/test-utils';
import { SitesView } from './SitesView';

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
}));

vi.mock('../../shared/hooks/useSites', () => ({
  useSites: () => ({
    data: [{ id: 'site-1', name: 'Sede Centro', address: 'Calle 10' }],
    error: null,
    isLoading: false,
  }),
  useCreateSite: () => ({ isPending: false, mutateAsync: mocks.create }),
  useUpdateSite: () => ({ isPending: false, mutateAsync: mocks.update }),
  useDeleteSite: () => ({ isPending: false, mutateAsync: mocks.remove }),
}));

describe('SitesView', () => {
  it('loads sites through the query hook and creates a site through the mutation hook', async () => {
    mocks.create.mockResolvedValue({ id: 'site-2', name: 'Sede Norte', address: 'Calle 20' });
    const { user } = renderWithProviders(<SitesView />);

    expect(screen.getByText('Sede Centro')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Nueva sede' }));
    await user.type(screen.getByLabelText('Nombre de la sede'), 'Sede Norte');
    await user.type(screen.getByLabelText('Dirección'), 'Calle 20');
    await user.click(screen.getByRole('button', { name: 'Crear sede' }));

    expect(mocks.create).toHaveBeenCalledWith({ name: 'Sede Norte', address: 'Calle 20' });
  });

  it('edits a site chosen from its card menu', async () => {
    mocks.update.mockResolvedValue({ id: 'site-1', name: 'Sede Centro', address: 'Calle 11' });
    const { user } = renderWithProviders(<SitesView />);

    await user.click(screen.getByRole('button', { name: 'Acciones de Sede Centro' }));
    await user.click(screen.getByRole('menuitem', { name: 'Editar' }));
    const address = screen.getByLabelText('Dirección');
    await user.clear(address);
    await user.type(address, 'Calle 11');
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(mocks.update).toHaveBeenCalledWith({
      id: 'site-1',
      input: { name: 'Sede Centro', address: 'Calle 11' },
    });
  });

  it('deletes a site after confirming from its card menu', async () => {
    mocks.remove.mockResolvedValue(undefined);
    const { user } = renderWithProviders(<SitesView />);

    await user.click(screen.getByRole('button', { name: 'Acciones de Sede Centro' }));
    await user.click(screen.getByRole('menuitem', { name: 'Eliminar' }));
    const dialog = screen.getByRole('dialog', { name: 'Eliminar sede' });
    expect(dialog).toHaveTextContent('¿Seguro que deseas eliminar Sede Centro?');
    await user.click(within(dialog).getByRole('button', { name: 'Eliminar' }));

    expect(mocks.remove).toHaveBeenCalledWith('site-1');
  });
});
