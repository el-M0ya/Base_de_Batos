import type { ReactNode } from 'react';
import { BadgeList } from '../../../shared/components/badges/BadgeList';
import { EmptyState } from '../../../shared/components/feedback/EmptyState';
import { messages } from '../../../shared/i18n/messages';
import type { MuscleGroup } from '../../../shared/types/muscleGroup';
import type { Routine } from '../../../shared/types/routine';
import type { Exercise } from '../../../shared/types/exercise';
import { RoutineSummaryTiles } from './RoutineSummaryTiles';
import { TrainingPlan } from './TrainingPlan';
import { buildTrainingPlan } from './trainingPlanSteps';
import { TrainingTypeMix } from './TrainingTypeMix';
import styles from './RoutineOverview.module.css';

const t = messages.routineDetail;

/** Props of the routine overview. */
export interface RoutineOverviewProps {
  routine: Routine;
  /** Exercise catalog, for names, types and muscle groups. */
  exercises: readonly Exercise[];
  /** Muscle group catalog, for the covered groups. */
  muscleGroups: readonly MuscleGroup[];
  /** Optional panel under the side column, e.g. the review history. */
  history?: { title: string; content: ReactNode };
}

function muscleGroupName(groupId: number, groupsById: ReadonlyMap<string, MuscleGroup>): string {
  // Real ids are numbers; the muscle group mock prefixes them with "muscle-group-".
  const group = groupsById.get(String(groupId)) ?? groupsById.get(`muscle-group-${groupId}`);
  return group?.name.trim() || t.muscleGroupFallback(String(groupId));
}

/** Card with a heading, used for every section. */
function Panel({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section className={styles.panel} aria-labelledby={id}>
      <h2 id={id} className={styles.panelTitle}>
        {title}
      </h2>
      {children}
    </section>
  );
}

/**
 * Body of a routine page: key numbers, training mix, muscle groups and the training plan.
 *
 * @remarks
 * Wide screens show the plan on the left and the other panels on the right;
 * phones stack them (summary panels, plan, then the optional history).
 *
 * @param props - Routine, catalogs and the optional history panel.
 */
export function RoutineOverview({
  routine,
  exercises,
  muscleGroups,
  history,
}: RoutineOverviewProps) {
  const { parameters } = routine;
  const groupsById = new Map(muscleGroups.map((group) => [group.id, group]));
  const coveredGroups = parameters.coveredMuscleGroupIds.map((groupId) => ({
    id: groupId,
    name: muscleGroupName(groupId, groupsById),
  }));
  const plan = buildTrainingPlan(routine.structure, routine.composition);

  return (
    <>
      <RoutineSummaryTiles
        totalExercises={parameters.totalExercises}
        intensity={parameters.intensityLevel}
        muscleGroupCount={coveredGroups.length}
      />

      <div className={`${styles.layout} ${history === undefined ? '' : styles.withHistory}`}>
        <div className={styles.side}>
          <Panel id="routine-mix-heading" title={t.panels.mix}>
            <TrainingTypeMix
              strength={parameters.strengthRatio}
              cardio={parameters.cardioRatio}
              flexibility={parameters.flexibilityRatio}
            />
          </Panel>
          <Panel id="routine-groups-heading" title={t.panels.muscleGroups}>
            {coveredGroups.length > 0 ? (
              <BadgeList label={t.panels.muscleGroups} items={coveredGroups} />
            ) : (
              <p className={styles.muted}>{t.noMuscleGroups}</p>
            )}
          </Panel>
        </div>

        <div className={styles.plan}>
          <Panel id="routine-plan-heading" title={t.panels.plan}>
            {plan.length > 0 ? (
              <TrainingPlan steps={plan} exercises={exercises} />
            ) : (
              <EmptyState
                title={t.emptyCompositionTitle}
                description={t.emptyCompositionDescription}
              />
            )}
          </Panel>
        </div>

        {history !== undefined && (
          <div className={styles.history}>
            <Panel id="routine-history-heading" title={history.title}>
              {history.content}
            </Panel>
          </div>
        )}
      </div>
    </>
  );
}
