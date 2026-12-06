import { Pencil, Trash2 } from 'lucide-react';
import { ActionsMenu } from '../../../shared/components/ActionsMenu';
import { messages } from '../../../shared/i18n/messages';
import type { TrainerAuthorization } from '../api/types';

const t = messages.programAccess.authorizations;

/** Props of an authorization's actions menu. */
export interface AuthorizationActionsProps {
  /** Authorization the actions apply to. */
  authorization: TrainerAuthorization;
  /** Opens the edit form. */
  onEdit: (authorization: TrainerAuthorization) => void;
  /** Asks to confirm the deletion. */
  onDelete: (authorization: TrainerAuthorization) => void;
}

/**
 * "⋯" menu with Editar and Eliminar for one authorization.
 *
 * @remarks
 * Shared by the desktop table and the phone cards, so both offer exactly the
 * same actions. The menu is named after the row, so screen readers can tell
 * the menus apart.
 *
 * @param props - Menu properties.
 */
export function AuthorizationActions({
  authorization,
  onEdit,
  onDelete,
}: AuthorizationActionsProps) {
  return (
    <ActionsMenu
      label={t.actionsLabel(authorization.trainerName, authorization.programName)}
      items={[
        {
          label: messages.common.edit,
          icon: <Pencil size={16} />,
          onSelect: () => onEdit(authorization),
        },
        {
          label: messages.common.delete,
          icon: <Trash2 size={16} />,
          onSelect: () => onDelete(authorization),
          tone: 'danger',
        },
      ]}
    />
  );
}
