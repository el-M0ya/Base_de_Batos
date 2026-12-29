import { RoutineStatusBadge } from '../../../shared/components/badges/RoutineStatusBadge';
import { formatDate } from '../../../shared/i18n/formatDate';
import { intlLocale } from '../../../shared/i18n/locale';
import { messages } from '../../../shared/i18n/messages';
import type { AssignableRoutine, RoutineDistribution } from '../api/types';
import styles from './RoutineDetails.module.css';

const t = messages.routineAssignment.details;

/** Percentages with at most one decimal, Spanish style ("33,3"). */
const percentFormatter = new Intl.NumberFormat(intlLocale, { maximumFractionDigits: 1 });

/**
 * Writes the distribution, largest share first: "Fuerza 50 % · Cardio 30 % · Flexibilidad 20 %".
 *
 * @param distribution - Share of each exercise type.
 */
function distributionText(distribution: RoutineDistribution): string {
  return (Object.keys(t.types) as (keyof RoutineDistribution)[])
    .map((type) => ({ type, share: distribution[type] }))
    .sort((a, b) => b.share - a.share)
    .map(({ type, share }) => t.share(t.types[type], percentFormatter.format(share)))
    .join(' · ');
}

/** Props of the routine details. */
export interface RoutineDetailsProps {
  /** Routine picked in the form. */
  routine: AssignableRoutine;
}

/**
 * "Detalle de la rutina" panel: what the administrator checks before assigning.
 *
 * @remarks
 * The status badge sits next to the title; the prototype also repeated it as
 * an "Estado" row, which was dropped.
 *
 * @param props - Panel properties.
 */
export function RoutineDetails({ routine }: RoutineDetailsProps) {
  const fields: [string, string | number][] = [
    [t.program, routine.programName],
    [t.creator, routine.creatorName],
    [t.creationDate, formatDate(routine.creationDate)],
    [t.exercises, routine.totalExercises ?? messages.common.emptyValue],
    [
      t.intensity,
      routine.intensity ? t.intensityLevels[routine.intensity] : messages.common.emptyValue,
    ],
  ];

  return (
    <section className={styles.panel} aria-label={t.title}>
      <div className={styles.header}>
        <span className={styles.title}>{t.title}</span>
        <RoutineStatusBadge status={routine.status} />
      </div>
      <dl className={styles.fields}>
        {fields.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
        <div className={styles.wide}>
          <dt>{t.distribution}</dt>
          <dd>
            {routine.distribution
              ? distributionText(routine.distribution)
              : messages.common.emptyValue}
          </dd>
        </div>
      </dl>
    </section>
  );
}
