import type { ReactNode } from 'react';
import { Badge } from '../../../shared/components/badges/Badge';
import { IntensityLabel } from '../../../shared/components/badges/IntensityLabel';
import { ProgramIcon } from '../../../shared/components/identity/ProgramIcon';
import { messages } from '../../../shared/i18n/messages';
import styles from './RoutineSummaryCard.module.css';

const t = messages.reports.routinePerformance;
const VISIBLE_EXERCISES = 6;

/** Props of the routine summary card. */
export interface RoutineSummaryCardProps {
  /** Small text above the name: the program, or "program · Tu rutina activa". */
  eyebrow: string;
  routineName: string;
  /** Program, for its icon colors; omitted when unknown (client view). */
  programId?: number | undefined;
  intensity: string | null;
  exerciseCount: number;
  exerciseNames: readonly string[];
  /** Extra block at the bottom (the client's own progress). */
  children?: ReactNode;
}

/**
 * Routine of REP-04: program, name, intensity, exercise count and the first
 * exercises as chips (RF-38 "exercises by intensity").
 */
export function RoutineSummaryCard({
  eyebrow,
  routineName,
  programId,
  intensity,
  exerciseCount,
  exerciseNames,
  children,
}: RoutineSummaryCardProps) {
  const visible = exerciseNames.slice(0, VISIBLE_EXERCISES);
  const hidden = exerciseNames.length - visible.length;

  return (
    <section className={styles.card} aria-label={t.routineSummaryLabel}>
      <div className={styles.main}>
        <ProgramIcon size="small" programId={programId} />
        <div className={styles.body}>
          <p className={styles.eyebrow}>{eyebrow}</p>
          <div className={styles.titleRow}>
            <h2 className={styles.title}>{routineName}</h2>
            {intensity !== null && <IntensityLabel intensity={intensity} />}
          </div>
          <p className={styles.count}>{t.exerciseCount(exerciseCount)}</p>
          {visible.length > 0 && (
            <ul className={styles.exercises}>
              {visible.map((name) => (
                <li key={name}>
                  <Badge tone="info" dot={false} compact>
                    {name}
                  </Badge>
                </li>
              ))}
              {hidden > 0 && (
                <li>
                  <Badge tone="neutral" dot={false} compact>
                    {t.moreExercises(hidden)}
                  </Badge>
                </li>
              )}
            </ul>
          )}
        </div>
      </div>
      {children !== undefined && <div className={styles.extra}>{children}</div>}
    </section>
  );
}
