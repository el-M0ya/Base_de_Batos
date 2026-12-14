import { Pencil, Trash2 } from 'lucide-react';
import { messages } from '../../i18n/messages';
import { ActionsMenu } from './ActionsMenu';

/** Props of a record's actions menu. */
export interface RowActionsProps {
  /** Accessible name naming the record, e.g. "Acciones de Pecho". */
  label: string;
  /** Opens the edit form for the record. */
  onEdit: () => void;
  /** Asks to confirm the record's deletion. */
  onDelete: () => void;
}

/**
 * "⋯" menu with Editar and Eliminar for one record.
 *
 * @remarks
 * The standard actions of an administration record (sites, programs, muscle
 * groups, authorizations), on its card or table row. Eliminar uses the danger
 * tone. The menu is named after the record, so screen readers can tell the
 * menus of a list apart.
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
