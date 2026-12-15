import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders, screen } from '../../../test/test-utils';
import { RowActions } from './RowActions';

describe('RowActions', () => {
  it('offers Editar and Eliminar in a menu named after the row', async () => {
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    const { user } = renderWithProviders(
      <RowActions label="Acciones de Pecho" onEdit={onEdit} onDelete={onDelete} />,
    );

    await user.click(screen.getByRole('button', { name: 'Acciones de Pecho' }));
    await user.click(screen.getByRole('menuitem', { name: 'Editar' }));
    expect(onEdit).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Acciones de Pecho' }));
    await user.click(screen.getByRole('menuitem', { name: 'Eliminar' }));
    expect(onDelete).toHaveBeenCalledTimes(1);
  });
});
