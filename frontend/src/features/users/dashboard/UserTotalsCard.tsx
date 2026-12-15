import { Users } from 'lucide-react';
import { DashboardCard } from '../../../shared/components/dashboard/DashboardCard';
import { dashboardCardStatus } from '../../../shared/components/dashboard/dashboardCardStatus';
import { DashboardStat } from '../../../shared/components/dashboard/DashboardStat';
import { messages } from '../../../shared/i18n/messages';
import { countUsers } from './userTotals';
import { useUserList } from '../api/useUserList';
import styles from './UserTotalsCard.module.css';

const t = messages.dashboard.userTotals;

/**
 * Administrator's dashboard card: active accounts per role and how many are
 * deactivated.
 *
 * @remarks
 * There is no empty state: the administrator viewing it is an active account.
 */
export function UserTotalsCard() {
  const query = useUserList();
  const totals = countUsers(query.data ?? []);

  return (
    <DashboardCard
      title={t.title}
      icon={<Users />}
      status={dashboardCardStatus(query)}
      onRetry={() => void query.refetch()}
      link={{ to: '/users', label: t.link }}
    >
      <DashboardStat value={totals.active} label={t.count(totals.active)} />
      <ul className={styles.roles}>
        <li>{t.administrators(totals.administrators)}</li>
        <li>{t.trainers(totals.trainers)}</li>
        <li>{t.clients(totals.clients)}</li>
      </ul>
      {totals.inactive > 0 && <p className={styles.inactive}>{t.inactive(totals.inactive)}</p>}
    </DashboardCard>
  );
}
