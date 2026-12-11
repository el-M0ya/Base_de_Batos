import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders, screen } from '../../../test/test-utils';
import { DataTable } from '../DataTable/DataTable';
import { actionsColumn } from '../DataTable/actionsColumn';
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

describe('actionsColumn', () => {
  const rows = [
    { id: '1', name: 'Pecho' },
    { id: '2', name: 'Espalda' },
  ];

  it('adds one "⋯" menu per row, with the row, and no visible header', async () => {
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    const { user } = renderWithProviders(
      <DataTable
        columns={[{ accessor: 'name', header: 'Nombre' }, actionsColumn({ onEdit, onDelete })]}
        data={rows}
      />,
    );

    expect(screen.queryByRole('button', { name: /Editar registro/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Acciones de Espalda' }));
    await user.click(screen.getByRole('menuitem', { name: 'Eliminar' }));

    expect(onDelete).toHaveBeenCalledWith(rows[1]);
    expect(onEdit).not.toHaveBeenCalled();
  });
});
