import { RowActions } from '../../../shared/components/actions/RowActions';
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
 * same actions. An authorization has no single name, so it names the menu
 * after the trainer and the program instead of `messages.common.rowActions`.
 *
 * @param props - Menu properties.
 */
export function AuthorizationActions({
  authorization,
  onEdit,
  onDelete,
}: AuthorizationActionsProps) {
  return (
    <RowActions
      label={t.actionsLabel(authorization.trainerName, authorization.programName)}
      onEdit={() => onEdit(authorization)}
      onDelete={() => onDelete(authorization)}
    />
  );
}
