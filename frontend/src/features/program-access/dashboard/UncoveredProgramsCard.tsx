import { ShieldAlert, TriangleAlert } from 'lucide-react';
import { Badge } from '../../../shared/components/Badge';
import { DashboardCard } from '../../../shared/components/DashboardCard';
import { dashboardCardStatus } from '../../../shared/components/dashboardCardStatus';
import { messages } from '../../../shared/i18n/messages';
import { findCoverageGaps } from '../api/coverage';
import { todayIsoDate } from '../../../shared/utils/isoDate';
import { useAuthorizations, useProgramAccessOptions } from '../api/useProgramAccess';
import styles from './UncoveredProgramsCard.module.css';

const t = messages.dashboard.uncoveredPrograms;

/** No filter: the card needs every authorization. */
const ALL_AUTHORIZATIONS = {};

/**
 * Administrator's dashboard card: programs where, today, no trainer may
 * generate routines or no one may validate them.
 *
 * @remarks
 * Joins two queries the authorizations screen already uses: the programs
 * (from the form options) and every authorization.
 */
export function UncoveredProgramsCard() {
  const options = useProgramAccessOptions();
  const authorizations = useAuthorizations(ALL_AUTHORIZATIONS);
  const gaps = findCoverageGaps(
    options.data?.programs ?? [],
    authorizations.data ?? [],
    todayIsoDate(),
  );

  return (
    <DashboardCard
      title={t.title}
      icon={<ShieldAlert />}
      status={dashboardCardStatus(options, authorizations)}
      onRetry={() => {
        void options.refetch();
        void authorizations.refetch();
      }}
      link={gaps.length > 0 ? { to: '/authorizations', label: t.link } : undefined}
    >
      {gaps.length === 0 ? (
        <p>{t.empty}</p>
      ) : (
        <ul className={styles.list}>
          {gaps.map((gap) => (
            <li key={gap.programId} className={styles.program}>
              <span className={styles.name}>{gap.programName}</span>
              <span className={styles.chips}>
                {gap.missingGenerate && <GapChip label={t.noGenerator} />}
                {gap.missingValidate && <GapChip label={t.noValidator} />}
              </span>
            </li>
          ))}
        </ul>
      )}
    </DashboardCard>
  );
}

/** Amber warning chip with what the program is missing. */
function GapChip({ label }: { label: string }) {
  return (
    <Badge tone="warning" icon={<TriangleAlert size={14} aria-hidden="true" />}>
      {label}
    </Badge>
  );
}
