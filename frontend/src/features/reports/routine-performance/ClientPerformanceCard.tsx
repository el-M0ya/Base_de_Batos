import { Avatar } from '../../../shared/components/identity/Avatar';
import { Badge } from '../../../shared/components/badges/Badge';
import { formatPercent } from '../../../shared/i18n/formatPercent';
import { messages } from '../../../shared/i18n/messages';
import { getRoutineCompletionTone, type ClientPerformance } from './routinePerformanceData';
import styles from './ClientPerformanceCard.module.css';

const t = messages.reports.routinePerformance;

/** One client of the routine: sessions, completed sessions and completion. */
export function ClientPerformanceCard({ client }: { client: ClientPerformance }) {
  const rate = client.completionRate;
  const tone = rate === null ? null : getRoutineCompletionTone(rate);

  return (
    <article className={styles.card}>
      <div className={styles.header}>
        <Avatar />
        <div className={styles.identity}>
          <h3 className={styles.name}>{client.clientName}</h3>
          <p className={rate === null ? styles.noSessions : styles.sessions}>
            {rate === null
              ? t.noSessionsYet
              : t.clientSessions(client.sessionCount, client.completedSessionCount)}
          </p>
        </div>
        {rate !== null && tone !== null && (
          <Badge tone={tone} dot={false}>
            {formatPercent(rate)}
          </Badge>
        )}
      </div>
      {rate !== null && tone !== null && (
        <div className={styles.track} aria-hidden="true">
          <span
            className={`${styles.bar} ${styles[tone]}`}
            style={{ width: `${Math.min(1, Math.max(0, rate)) * 100}%` }}
          />
        </div>
      )}
    </article>
  );
}
