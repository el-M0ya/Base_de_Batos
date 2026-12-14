import { messages } from '../../shared/i18n/messages';

/**
 * Spanish name of a role; an unknown role is written as it comes.
 *
 * @param role - Frontend role, e.g. `trainer`.
 */
export function formatRole(role: string): string {
  const labels: Readonly<Record<string, string>> = {
    administrator: messages.users.form.roleAdministrator,
    trainer: messages.users.form.roleTrainer,
    client: messages.users.form.roleClient,
  };
  return labels[role] ?? role;
}

/**
 * Spanish name of an account status ("Activa" or "Inactiva").
 *
 * @param status - Account status, e.g. `active`.
 */
export function formatStatus(status: string): string {
  const labels: Readonly<Record<string, string>> = {
    active: messages.users.status.active,
    inactive: messages.users.status.inactive,
  };
  return labels[status] ?? status;
}
