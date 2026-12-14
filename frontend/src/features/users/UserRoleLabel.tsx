import type { UserRole } from '../../shared/types/users';
import { ROLE_ICON } from '../../shared/components/identity/roleIcon';
import { formatRole } from './userLabels';
import styles from './UserRoleLabel.module.css';

/**
 * Role with its colored icon, the same icons as the dashboard role chip.
 *
 * @remarks
 * Used by the table and the phone cards. The text keeps the normal color;
 * only the icon carries the role color. An unknown role is written as it
 * comes, without an icon.
 *
 * @param props - The account's role.
 */
export function UserRoleLabel({ role }: { role: string }) {
  const Icon = role in ROLE_ICON ? ROLE_ICON[role as UserRole] : undefined;
  return (
    <span className={styles.role}>
      {Icon !== undefined && (
        <Icon size={16} className={`${styles.roleIcon} ${styles[role] ?? ''}`} aria-hidden="true" />
      )}
      {formatRole(role)}
    </span>
  );
}
