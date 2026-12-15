import { LogOut } from 'lucide-react';
import { Avatar } from '../../shared/components/identity/Avatar';
import { RoleName } from '../../shared/components/identity/RoleName';
import { messages } from '../../shared/i18n/messages';
import type { UserRole } from '../../shared/types/roles';
import styles from './UserCard.module.css';

/** Props of the session card. */
export interface UserCardProps {
  /** Email of the signed-in user. */
  email: string;
  /** Role of the session; picks the color of the role name. */
  role: UserRole;
  /** Role name to show (see `roleLabel`, e.g. "Jefe de sala"). */
  roleName: string;
  /** Ends the session. */
  onLogout: () => void;
}

/**
 * Card at the bottom of the menu: who is signed in and the logout button.
 *
 * @remarks
 * Below the email, the role name in its role color (shared `RoleName`, also
 * used by Configuración): green for clients, blue for trainers and room
 * chiefs, bold violet for administrators. The logout button is
 * icon-only, so its name comes from `aria-label` and `title` shows it on hover.
 *
 * @param props - Card properties.
 */
export function UserCard({ email, role, roleName, onLogout }: UserCardProps) {
  return (
    <div className={styles.card}>
      <Avatar />
      <div className={styles.identity}>
        <span className={styles.email} title={email}>
          {email}
        </span>
        <RoleName role={role} name={roleName} className={styles.role} />
      </div>
      <button
        type="button"
        className={styles.logout}
        onClick={onLogout}
        aria-label={messages.nav.logout}
        title={messages.nav.logout}
      >
        <LogOut size={18} aria-hidden="true" />
      </button>
    </div>
  );
}
