import { UserX, Users } from 'lucide-react';
import { DashboardCard } from '../../../shared/components/dashboard/DashboardCard';
import { dashboardCardStatus } from '../../../shared/components/dashboard/dashboardCardStatus';
import { DashboardStat } from '../../../shared/components/dashboard/DashboardStat';
import { SegmentedBar } from '../../../shared/components/dashboard/SegmentedBar';
import { messages } from '../../../shared/i18n/messages';
import { countUsers } from './userTotals';
import { useUserList } from '../api/useUserList';
import styles from './UserTotalsCard.module.css';

const t = messages.dashboard.userTotals;

/**
 * Administrator's dashboard card: active accounts, split per role in a bar,
 * and how many are deactivated.
 *
 * @remarks
 * There is no empty state: the administrator viewing it is an active account.
 * The bar uses the role colors of the shell (`--color-role-*`).
 */
export function UserTotalsCard() {
  const query = useUserList();
  const totals = countUsers(query.data ?? []);

  return (
    <DashboardCard
      title={t.title}
      icon={<Users />}
      accent="var(--color-primary)"
      status={dashboardCardStatus(query)}
      onRetry={() => void query.refetch()}
      link={{ to: '/users', label: t.link }}
    >
      <DashboardStat value={totals.active} label={t.count(totals.active)} />
      <SegmentedBar
        label={t.byRole}
        segments={[
          {
            key: 'administrators',
            label: t.administrators,
            value: totals.administrators,
            color: 'var(--color-role-administrator)',
          },
          {
            key: 'trainers',
            label: t.trainers,
            value: totals.trainers,
            color: 'var(--color-role-trainer)',
          },
          {
            key: 'clients',
            label: t.clients,
            value: totals.clients,
            color: 'var(--color-role-client)',
          },
        ]}
      />
      {totals.inactive > 0 && (
        <p className={styles.inactive}>
          <UserX size={16} aria-hidden="true" />
          {t.inactive(totals.inactive)}
        </p>
      )}
    </DashboardCard>
  );
}
