import type { ReactNode } from 'react';
import { Dumbbell, ShieldUser, User } from 'lucide-react';
import { useAuth } from '../shared/auth/useAuth';
import { messages } from '../shared/i18n/messages';
import type { AuthenticatedUser } from '../shared/types/roles';
import styles from './DashboardView.module.css';

const t = messages.dashboard;

/**
 * Text and icon of the role chip. A trainer who can validate routines is shown
 * as room chief ("Jefe de sala"), as in the prototypes.
 *
 * @param user - Authenticated user.
 */
function roleChip(user: AuthenticatedUser): { label: string; icon: ReactNode } {
  switch (user.role) {
    case 'administrator':
      return { label: t.roles.administrator, icon: <ShieldUser size={16} /> };
    case 'trainer':
      return {
        label: user.capabilities.can_validate ? t.roles.roomChief : t.roles.trainer,
        icon: <Dumbbell size={16} />,
      };
    case 'client':
      return { label: t.roles.client, icon: <User size={16} /> };
  }
}

/**
 * Home page of an authenticated user (`/`), from frontend_models/dashboard.
 *
 * @remarks
 * Shows a greeting with the user's role. The cards with what is pending for
 * that role are added below the greeting. The router only renders this page
 * with a session, so `user` is never `null` here.
 */
export function DashboardView() {
  const { user } = useAuth();
  if (user === null) return null;

  const chip = roleChip(user);

  return (
    <div className={styles.page}>
      <header className={styles.greeting}>
        <h1 className={styles.title}>{t.greeting(user.email)}</h1>
        <span className={styles.roleChip}>
          <span aria-hidden="true">{chip.icon}</span>
          {chip.label}
        </span>
        <p className={styles.subtitle}>{t.subtitle}</p>
      </header>
    </div>
  );
}
