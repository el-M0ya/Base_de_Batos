import { KeyRound, Pencil, UserCheck, UserX } from 'lucide-react';
import type { UserAccount } from '../../shared/types/users';
import { ActionsMenu, type ActionsMenuItem } from '../../shared/components/actions/ActionsMenu';
import { messages } from '../../shared/i18n/messages';

/** Props of an account's actions menu. */
export interface UserActionsProps {
  /** Account the actions apply to. */
  user: UserAccount;
  /** Opens the edit dialog. */
  onEdit: (user: UserAccount) => void;
  /** Opens the password reset dialog. */
  onResetPassword: (user: UserAccount) => void;
  /** Opens the deactivation confirmation for the account. */
  onDeactivate: (user: UserAccount) => void;
  /** Reactivates the account. */
  onReactivate: (user: UserAccount) => void;
}

/**
 * "⋯" menu of one account: Editar, plus Restablecer contraseña and Desactivar
 * while the account is active, or Reactivar while it is inactive.
 *
 * @remarks
 * Sits on the top right of each account card. An inactive account cannot
 * sign in, so it offers no password reset until it is reactivated.
 * Desactivar uses the danger tone, like Eliminar elsewhere; Reactivar needs no
 * confirmation because it undoes nothing. The menu is named after the
 * account's name.
 *
 * @param props - Menu properties.
 */
export function UserActions({
  user,
  onEdit,
  onResetPassword,
  onDeactivate,
  onReactivate,
}: UserActionsProps) {
  const items: ActionsMenuItem[] = [
    { label: messages.common.edit, icon: <Pencil size={16} />, onSelect: () => onEdit(user) },
  ];
  if (user.status === 'active') {
    items.push({
      label: messages.users.resetPassword.menuItem,
      icon: <KeyRound size={16} />,
      onSelect: () => onResetPassword(user),
    });
    items.push({
      label: messages.users.deactivateButton,
      icon: <UserX size={16} />,
      onSelect: () => onDeactivate(user),
      tone: 'danger',
    });
  } else {
    items.push({
      label: messages.users.reactivateButton,
      icon: <UserCheck size={16} />,
      onSelect: () => onReactivate(user),
    });
  }
  return <ActionsMenu label={messages.common.rowActions(user.name)} items={items} />;
}
