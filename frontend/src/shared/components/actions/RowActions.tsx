import { Pencil, Trash2 } from 'lucide-react';
import { messages } from '../../i18n/messages';
import { ActionsMenu } from './ActionsMenu';

/** Props of a row's actions menu. */
export interface RowActionsProps {
  /** Accessible name naming the row, e.g. "Acciones de Pecho". */
  label: string;
  /** Opens the edit form for the row. */
  onEdit: () => void;
  /** Asks to confirm the row's deletion. */
  onDelete: () => void;
}

/**
 * "⋯" menu with Editar and Eliminar for one record.
 *
 * @remarks
 * The standard actions of an administration list (sites, programs, muscle
 * groups, authorizations). Eliminar uses the danger tone. The menu is named
 * after the row, so screen readers can tell the menus of a table apart.
 *
 * @param props - Menu properties.
 */
export function RowActions({ label, onEdit, onDelete }: RowActionsProps) {
  return (
    <ActionsMenu
      label={label}
      items={[
        { label: messages.common.edit, icon: <Pencil size={16} />, onSelect: onEdit },
        {
          label: messages.common.delete,
          icon: <Trash2 size={16} />,
          onSelect: onDelete,
          tone: 'danger',
        },
      ]}
    />
  );
}
