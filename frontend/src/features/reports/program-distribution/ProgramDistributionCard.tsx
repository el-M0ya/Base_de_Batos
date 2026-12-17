import { CircleCheck, CircleX, Clock } from 'lucide-react';
import { SegmentedBar } from '../../../shared/components/dashboard/SegmentedBar';
import { ProgramIcon } from '../../../shared/components/identity/ProgramIcon';
import { messages } from '../../../shared/i18n/messages';
import {
  INTENSITY_ORDER,
  barPercent,
  visibleMuscleGroups,
  type ProgramDistribution,
} from './programDistributionData';
import styles from './ProgramDistributionCard.module.css';

const t = messages.reports.programDistribution;

const INTENSITY_COLORS = {
  HIGH: 'var(--color-intensity-high)',
  MEDIUM: 'var(--color-intensity-medium)',
  LOW: 'var(--color-intensity-low)',
} as const;

/**
 * One program of REP-05: approved routines and exercises, the intensity bar,
 * the most used muscle groups and the balance line.
 *
 * @remarks
 * A program without approved routines keeps its card (so the comparison
 * shows it) with a short note instead of empty bars.
 */
export function ProgramDistributionCard({ program }: { program: ProgramDistribution }) {
  const { visible, hidden } = visibleMuscleGroups(program.muscleGroups);
  const hasData = program.routineCount > 0 && program.exerciseCount > 0;

  return (
    <article className={styles.card} aria-labelledby={`program-${program.programId}`}>
      <header className={styles.header}>
        <ProgramIcon size="small" programId={program.programId} />
        <div className={styles.heading}>
          <h3 id={`program-${program.programId}`} className={styles.title}>
            {program.programName}
          </h3>
          <p className={styles.meta}>
            {hasData
              ? `${t.approvedRoutines(program.routineCount)} · ${t.exerciseCountValue(program.exerciseCount)}`
              : t.noApprovedRoutines}
          </p>
        </div>
      </header>

      {hasData ? (
        <>
          <section className={styles.section}>
            <h4 className={styles.sectionTitle}>{t.intensityTitle}</h4>
            <SegmentedBar
              label={t.intensityLegend(program.programName)}
              segments={INTENSITY_ORDER.map((level) => ({
                key: level,
                label: t.intensityLevels[level],
                value: program.byIntensity[level],
                color: INTENSITY_COLORS[level],
              }))}
            />
          </section>

          <section className={styles.section}>
            <h4 className={styles.sectionTitle}>{t.muscleGroupsTitle}</h4>
            <ul className={styles.groups} aria-label={t.muscleGroupsLegend(program.programName)}>
              {visible.map((group) => (
                <li key={group.id} className={styles.group}>
                  <span className={styles.groupName}>{group.name}</span>
                  <span className={styles.track} aria-hidden="true">
                    <span
                      className={styles.fill}
                      style={{ width: `${barPercent(group.exerciseCount, visible)}%` }}
                    />
                  </span>
                  <span className={styles.groupValue}>{group.exerciseCount}</span>
                </li>
              ))}
            </ul>
            {hidden > 0 && <p className={styles.more}>{t.moreMuscleGroups(hidden)}</p>}
          </section>
        </>
      ) : (
        <p className={styles.empty}>{t.noApprovedRoutinesDescription}</p>
      )}

      <BalanceLine met={program.balanceCriteriaMet} />
    </article>
  );
}

/** Gray line while the criteria are undefined; green or red once the backend decides. */
function BalanceLine({ met }: { met: boolean | null }) {
  if (met === null) {
    return (
      <p className={styles.balance}>
        <Clock size={14} aria-hidden="true" />
        {t.balancePending}
      </p>
    );
  }
  const Icon = met ? CircleCheck : CircleX;
  return (
    <p className={`${styles.balance} ${met ? styles.balanceMet : styles.balanceNotMet}`}>
      <Icon size={14} aria-hidden="true" />
      {met ? t.balanceMet : t.balanceNotMet}
    </p>
  );
}
