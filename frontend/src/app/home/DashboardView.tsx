import type { ReactNode } from 'react';
import { ActiveRoutineCard } from '../../features/active-routine/dashboard/ActiveRoutineCard';
import { LatestAdjustmentCard } from '../../features/adjustments/client/LatestAdjustmentCard';
import { AssignedAdjustmentsCard } from '../../features/adjustments/trainer/AssignedAdjustmentsCard';
import { UncoveredProgramsCard } from '../../features/program-access/dashboard/UncoveredProgramsCard';
import { MyRoutinesCard } from '../../features/routines/dashboard/MyRoutinesCard';
import { PendingReviewsCard } from '../../features/routines-review/dashboard/PendingReviewsCard';
import { UserTotalsCard } from '../../features/users/dashboard/UserTotalsCard';
import { useAuth } from '../../shared/auth/useAuth';
import { useAccountNames } from '../../shared/hooks/useAccountNames';
import { messages } from '../../shared/i18n/messages';
import { roleLabel } from '../../shared/i18n/roleLabel';
import type { AuthenticatedUser } from '../../shared/types/roles';
import { HomeHero } from './HomeHero';
import { HomeShortcuts } from './HomeShortcuts';
import { formatToday, greetingFor, heroActionFor } from './homeGreeting';
import { homeShortcutsFor } from './shortcutsForRole';
import styles from './DashboardView.module.css';

const t = messages.dashboard;

/**
 * Cards for the user's role. Each card belongs to its feature and loads its
 * own data; this page only decides which ones to show.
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
          {user.capabilities.can_generate && <MyRoutinesCard />}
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
 * Account ids are numbers in the backend; mock sessions use other strings,
 * which simply have no name to look up.
 *
 * @param id - Session user id.
 */
function numericIds(id: string): number[] {
  const value = Number(id);
  return Number.isInteger(value) ? [value] : [];
}

/**
 * Home page of an authenticated user (`/`).
 *
 * @remarks
 * A hero with today's date, a greeting for the time of day, the account and
 * the role's main action; the quick links (trainers only); then the cards of
 * the role (`roleCards`). The greeting uses the account name when `GET /users/names` returns it and
 * stays short ("Buenas tardes") otherwise; the email is always shown below.
 * The page lives in `app/` because it puts together pieces of several
 * features, like `routes.tsx`. The router only renders it with a session.
 */
export function DashboardView() {
  const { user } = useAuth();
  const names = useAccountNames(numericIds(user?.id ?? ''));
  if (user === null) return null;

  const now = new Date();
  const greeting = greetingFor(now);
  const name = names.get(Number(user.id));

  return (
    <div className={styles.page}>
      <HomeHero
        dateLabel={formatToday(now)}
        title={name === undefined ? greeting : t.greeting.withName(greeting, name)}
        email={user.email}
        role={user.role}
        roleLabel={roleLabel(user)}
        subtitle={t.subtitle[user.role]}
        action={heroActionFor(user)}
      />
      <HomeShortcuts shortcuts={homeShortcutsFor(user)} />
      <section
        className={user.role === 'client' ? `${styles.cards} ${styles.clientCards}` : styles.cards}
      >
        {roleCards(user)}
      </section>
    </div>
  );
}
