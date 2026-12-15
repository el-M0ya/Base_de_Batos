import { ShieldCheck, TriangleAlert } from 'lucide-react';
import { DashboardCard } from '../../../shared/components/dashboard/DashboardCard';
import { dashboardCardStatus } from '../../../shared/components/dashboard/dashboardCardStatus';
import { DashboardEmpty } from '../../../shared/components/dashboard/DashboardEmpty';
import { DashboardRow } from '../../../shared/components/dashboard/DashboardRow';
import { DashboardRowList } from '../../../shared/components/dashboard/DashboardRowList';
import { DashboardStat } from '../../../shared/components/dashboard/DashboardStat';
import { SegmentedBar } from '../../../shared/components/dashboard/SegmentedBar';
import { ProgramIcon } from '../../../shared/components/identity/ProgramIcon';
import { messages } from '../../../shared/i18n/messages';
import { findCoverageGaps } from '../api/coverage';
import { todayIsoDate } from '../../../shared/utils/isoDate';
import { useAuthorizations, useProgramAccessOptions } from '../api/useProgramAccess';
import styles from './UncoveredProgramsCard.module.css';

const t = messages.dashboard.uncoveredPrograms;

/** No filter: the card needs every authorization. */
const ALL_AUTHORIZATIONS = {};

/**
 * Numeric program id for `ProgramIcon`, or `undefined` when the id is not a
 * number (mock ids like "program-1"), which draws the plain program icon.
 *
 * @param programId - Program id as the program-access feature stores it.
 */
function numericProgramId(programId: string): number | undefined {
  const id = Number(programId);
  return Number.isInteger(id) ? id : undefined;
}

/**
 * Administrator's dashboard card: how many programs are fully covered today
 * and which ones miss a trainer who may generate or validate routines.
 *
 * @remarks
 * Joins two queries the authorizations screen already uses: the programs
 * (from the form options) and every authorization. The accent turns amber
 * while some program has a gap.
 */
export function UncoveredProgramsCard() {
  const options = useProgramAccessOptions();
  const authorizations = useAuthorizations(ALL_AUTHORIZATIONS);
  const programs = options.data?.programs ?? [];
  const gaps = findCoverageGaps(programs, authorizations.data ?? [], todayIsoDate());
  const covered = programs.length - gaps.length;

  return (
    <DashboardCard
      title={t.title}
      icon={<ShieldCheck />}
      accent={gaps.length > 0 ? 'var(--color-warning)' : 'var(--color-success)'}
      status={dashboardCardStatus(options, authorizations)}
      onRetry={() => {
        void options.refetch();
        void authorizations.refetch();
      }}
      link={gaps.length > 0 ? { to: '/authorizations', label: t.link } : undefined}
    >
      {programs.length > 0 && (
        <>
          <DashboardStat value={covered} label={t.covered(programs.length)} />
          <SegmentedBar
            label={t.coverageLabel}
            segments={[
              {
                key: 'covered',
                label: t.coveredLegend,
                value: covered,
                color: 'var(--color-success)',
              },
              {
                key: 'uncovered',
                label: t.uncoveredLegend,
                value: gaps.length,
                color: 'var(--color-warning)',
              },
            ]}
          />
        </>
      )}
      {gaps.length === 0 ? (
        <DashboardEmpty title={t.empty} />
      ) : (
        <DashboardRowList label={t.listLabel}>
          {gaps.map((gap) => (
            <DashboardRow
              key={gap.programId}
              to="/authorizations"
              leading={<ProgramIcon programId={numericProgramId(gap.programId)} />}
              title={gap.programName}
              meta={
                <>
                  {gap.missingGenerate && <GapChip label={t.noGenerator} />}
                  {gap.missingValidate && <GapChip label={t.noValidator} />}
                </>
              }
            />
          ))}
        </DashboardRowList>
      )}
    </DashboardCard>
  );
}

/**
 * Chip with what the program is missing.
 *
 * @remarks
 * As frontend_models/dashboard draws it: a quiet pill where only the warning
 * icon is colored, so a list of gaps does not shout.
 */
function GapChip({ label }: { label: string }) {
  return (
    <span className={styles.chip}>
      <TriangleAlert size={12} className={styles.chipIcon} aria-hidden="true" />
      {label}
    </span>
  );
}
