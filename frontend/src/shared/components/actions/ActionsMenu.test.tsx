import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders, screen } from '../../../test/test-utils';
import { ActionsMenu } from './ActionsMenu';

/** Renders a menu with two options and spies for them. */
function renderMenu() {
  const onEdit = vi.fn();
  const onDelete = vi.fn();
  const rendered = renderWithProviders(
    <>
      <ActionsMenu
        label="Acciones de Ana"
        items={[
          { label: 'Editar', onSelect: onEdit },
          { label: 'Eliminar', onSelect: onDelete, tone: 'danger' },
        ]}
      />
      <button type="button">Fuera</button>
    </>,
  );
  return { ...rendered, onEdit, onDelete };
}

describe('ActionsMenu', () => {
  it('starts closed and opens with the first option focused', async () => {
    const { user } = renderMenu();
    const trigger = screen.getByRole('button', { name: 'Acciones de Ana' });

    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    await user.click(trigger);

    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('menu', { name: 'Acciones de Ana' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Editar' })).toHaveFocus();
  });

  it('runs the chosen option and closes', async () => {
    const { user, onEdit, onDelete } = renderMenu();

    await user.click(screen.getByRole('button', { name: 'Acciones de Ana' }));
    await user.click(screen.getByRole('menuitem', { name: 'Eliminar' }));

    expect(onDelete).toHaveBeenCalledOnce();
    expect(onEdit).not.toHaveBeenCalled();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('moves with the arrows and closes with Escape, returning focus', async () => {
    const { user } = renderMenu();
    const trigger = screen.getByRole('button', { name: 'Acciones de Ana' });

    await user.click(trigger);
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: 'Eliminar' })).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: 'Editar' })).toHaveFocus();
    await user.keyboard('{End}');
    expect(screen.getByRole('menuitem', { name: 'Eliminar' })).toHaveFocus();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('closes on a click outside and on a second click of the trigger', async () => {
    const { user } = renderMenu();
    const trigger = screen.getByRole('button', { name: 'Acciones de Ana' });

    await user.click(trigger);
    await user.click(screen.getByRole('button', { name: 'Fuera' }));
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    await user.click(trigger);
    await user.click(trigger);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });
});
