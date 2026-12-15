import type { ReactNode } from 'react';
import { ActiveRoutineCard } from '../features/active-routine/dashboard/ActiveRoutineCard';
import { LatestAdjustmentCard } from '../features/adjustments/client/LatestAdjustmentCard';
import { AssignedAdjustmentsCard } from '../features/adjustments/trainer/AssignedAdjustmentsCard';
import { UncoveredProgramsCard } from '../features/program-access/dashboard/UncoveredProgramsCard';
import { PendingReviewsCard } from '../features/routines-review/dashboard/PendingReviewsCard';
import { UserTotalsCard } from '../features/users/dashboard/UserTotalsCard';
import { useAuth } from '../shared/auth/useAuth';
import { ROLE_ICON } from '../shared/components/identity/roleIcon';
import { messages } from '../shared/i18n/messages';
import { roleLabel } from '../shared/i18n/roleLabel';
import type { AuthenticatedUser } from '../shared/types/roles';
import styles from './DashboardView.module.css';

const t = messages.dashboard;

/**
 * Cards of what is pending for the user's role. Each card belongs to its
 * feature and loads its own data; this page only decides which ones to show.
 *
 * @param user - Authenticated user.
 */
function roleCards(user: AuthenticatedUser): ReactNode {
  switch (user.role) {
    case 'administrator':
      return (
        <>
          <UserTotalsCard />
          <UncoveredProgramsCard />
        </>
      );
    case 'trainer':
      return (
        <>
          {user.capabilities.can_validate && <PendingReviewsCard />}
          <AssignedAdjustmentsCard trainerId={user.id} />
        </>
      );
    case 'client':
      return (
        <>
          <ActiveRoutineCard clientId={user.id} />
          <LatestAdjustmentCard clientId={user.id} />
        </>
      );
  }
}

/**
 * Home page of an authenticated user (`/`), from frontend_models/dashboard.
 *
 * @remarks
 * Shows a greeting with the user's role and, below it, the cards with what is
 * pending for that role (`roleCards`). The page lives in `app/` because it puts
 * together pieces of several features, like `routes.tsx`. The router only
 * renders it with a session, so `user` is never `null` here.
 */
export function DashboardView() {
  const { user } = useAuth();
  if (user === null) return null;

  const RoleIcon = ROLE_ICON[user.role];

  return (
    <div className={styles.page}>
      <header className={styles.greeting}>
        <h1 className={styles.title}>{t.greeting(user.email)}</h1>
        <span className={styles.roleChip}>
          <span aria-hidden="true">
            <RoleIcon size={16} />
          </span>
          {roleLabel(user)}
        </span>
        <p className={styles.subtitle}>{t.subtitle}</p>
      </header>
      <section
        className={user.role === 'client' ? `${styles.cards} ${styles.clientCards}` : styles.cards}
      >
        {roleCards(user)}
      </section>
    </div>
  );
}
