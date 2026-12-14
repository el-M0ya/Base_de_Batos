import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRightLeft, CalendarDays, UserRound } from 'lucide-react';
import { BadgeList } from '../../../shared/components/badges/BadgeList';
import { RoutineStatusBadge } from '../../../shared/components/badges/RoutineStatusBadge';
import { EmptyState } from '../../../shared/components/feedback/EmptyState';
import { ErrorState } from '../../../shared/components/feedback/ErrorState';
import { LoadingState } from '../../../shared/components/feedback/LoadingState';
import { formatDate } from '../../../shared/i18n/formatDate';
import { messages } from '../../../shared/i18n/messages';
import type { MuscleGroup } from '../../../shared/types/muscleGroup';
import type { Routine, RoutineValidation } from '../../../shared/types/routine';
import type { Exercise } from '../../exercises/api/types';
import { RoutineSummaryTiles } from '../components/RoutineSummaryTiles';
import { TrainingPlan } from '../components/TrainingPlan';
import { TrainingTypeMix } from '../components/TrainingTypeMix';
import { buildTrainingPlan } from '../components/trainingPlanSteps';
import { RoutineValidationHistory } from './RoutineValidationHistory';
import styles from './RoutineDetailView.module.css';

const t = messages.routineDetail;

/** Props for the routine detail presentational view. */
export interface RoutineDetailViewProps {
  routine: Routine | undefined;
  /** Name of the routine's program, when the trainer's program list has it. */
  programName: string | undefined;
  /** Names of the creator and reviewers by account id. */
  accountNames: ReadonlyMap<number, string>;
  exercises: Exercise[];
  muscleGroups: MuscleGroup[];
  validations?: RoutineValidation[];
  state: 'loading' | 'error' | 'not-found' | 'ready';
  onRetry: () => void;
  isRetrying?: boolean;
}

function muscleGroupName(groupId: number, groupsById: ReadonlyMap<string, MuscleGroup>): string {
  // Real ids are numbers; the muscle group mock prefixes them with "muscle-group-".
  const group = groupsById.get(String(groupId)) ?? groupsById.get(`muscle-group-${groupId}`);
  return group?.name.trim() || t.muscleGroupFallback(String(groupId));
}

/** Card with a heading, used for every section of the page. */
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

/** Presents a routine: header, key numbers, training mix, muscle groups, plan and reviews. */
export function RoutineDetailView({
  routine,
  programName,
  accountNames,
  exercises,
  muscleGroups,
  validations = [],
  state,
  onRetry,
  isRetrying = false,
}: RoutineDetailViewProps) {
  if (state === 'loading') {
    return <LoadingState message={t.loading} />;
  }

  if (state === 'error') {
    return <ErrorState onRetry={onRetry} isRetrying={isRetrying} />;
  }

  if (state === 'not-found' || routine === undefined) {
    return <EmptyState title={t.notFoundTitle} description={t.notFoundDescription} />;
  }

  const { parameters } = routine;
  const groupsById = new Map(muscleGroups.map((group) => [group.id, group]));
  const coveredGroups = parameters.coveredMuscleGroupIds.map((groupId) => ({
    id: groupId,
    name: muscleGroupName(groupId, groupsById),
  }));
  const plan = buildTrainingPlan(routine.structure, routine.composition);
  const creatorName =
    accountNames.get(routine.idTrainerCreator) ??
    t.trainerReference(String(routine.idTrainerCreator));

  return (
    <main className={styles.page}>
      <Link to="/routines" className={styles.back}>
        <ArrowLeft size={16} aria-hidden="true" />
        {t.back}
      </Link>

      <header className={styles.hero}>
        <p className={styles.eyebrow}>
          {programName ?? t.programReference(String(routine.idWorkoutProgram))}
        </p>
        <div className={styles.titleRow}>
          <h1 className={styles.title}>{t.title(String(routine.id))}</h1>
          <RoutineStatusBadge status={routine.status} />
        </div>
        <p className={styles.meta}>
          <span className={styles.metaItem}>
            <UserRound size={16} aria-hidden="true" />
            {t.createdBy(creatorName)}
          </span>
          <span className={styles.metaItem}>
            <CalendarDays size={16} aria-hidden="true" />
            {formatDate(routine.creationDate)}
          </span>
        </p>
        {(routine.idRoutineOrigin !== undefined || routine.idSuccessorRoutine !== undefined) && (
          <p className={styles.lineage}>
            {routine.idRoutineOrigin !== undefined && (
              <Link to={`/routines/${routine.idRoutineOrigin}`} className={styles.lineageLink}>
                <ArrowRightLeft size={14} aria-hidden="true" />
                {t.replaces(String(routine.idRoutineOrigin))}
              </Link>
            )}
            {routine.idSuccessorRoutine !== undefined && (
              <Link to={`/routines/${routine.idSuccessorRoutine}`} className={styles.lineageLink}>
                <ArrowRightLeft size={14} aria-hidden="true" />
                {t.replacedBy(String(routine.idSuccessorRoutine))}
              </Link>
            )}
          </p>
        )}
      </header>

      <RoutineSummaryTiles
        totalExercises={parameters.totalExercises}
        intensity={parameters.intensityLevel}
        muscleGroupCount={coveredGroups.length}
      />

      <div className={styles.layout}>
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

        <div className={styles.history}>
          <Panel id="routine-validations-heading" title={t.panels.validations}>
            <RoutineValidationHistory validations={validations} reviewerNames={accountNames} />
          </Panel>
        </div>
      </div>
    </main>
  );
}
