import type { ReactNode } from 'react';
import { Dumbbell, Flame, Repeat, Timer } from 'lucide-react';
import { Badge } from '../../../shared/components/badges/Badge';
import { ExerciseTypeLabel } from '../../../shared/components/badges/ExerciseTypeLabel';
import { messages } from '../../../shared/i18n/messages';
import type { Exercise } from '../../exercises/api/types';
import type { PlanBlockStep, PlanExerciseStep, PlanGroupStep, PlanStep } from './trainingPlanSteps';
import styles from './TrainingPlan.module.css';

const t = messages.routineDetail;

/** Props of the training plan. */
export interface TrainingPlanProps {
  /** Steps built by `buildTrainingPlan`. */
  steps: readonly PlanStep[];
  /** Exercise catalog, for names, types and muscle groups. */
  exercises: readonly Exercise[];
}

/** "8 min" for whole minutes, "90 s" otherwise. */
function formatDuration(seconds: number): string {
  return seconds >= 60 && seconds % 60 === 0 ? t.minutes(seconds / 60) : t.seconds(seconds);
}

/** Icon of a step without an exercise. */
function blockIcon(type: string): ReactNode {
  if (type === 'WARM_UP') return <Flame size={18} />;
  if (type === 'REST') return <Timer size={18} />;
  return <Dumbbell size={18} />;
}

function blockName(type: string): string {
  return t.blockTypes[type as keyof typeof t.blockTypes] ?? t.unknownBlock;
}

/** Numbered exercise card: name, type, muscle group and its sets, repetitions and rest. */
function ExerciseStep({
  step,
  exercisesById,
}: {
  step: PlanExerciseStep;
  exercisesById: ReadonlyMap<string, Exercise>;
}) {
  // Real ids are numbers; the exercise mock prefixes them with "exercise-".
  const exercise =
    exercisesById.get(String(step.exerciseId)) ?? exercisesById.get(`exercise-${step.exerciseId}`);
  const name = exercise?.name.trim() || t.exerciseFallback(String(step.exerciseId));

  return (
    <article className={styles.exercise}>
      <span className={styles.number} aria-hidden="true">
        {step.number}
      </span>
      <div className={styles.exerciseBody}>
        <p className={styles.exerciseName}>{name}</p>
        {exercise !== undefined && (
          <p className={styles.exerciseMeta}>
            <ExerciseTypeLabel type={exercise.exerciseType} />
            {exercise.muscleGroupName.trim() !== '' && (
              <span className={styles.muscleGroup}>{exercise.muscleGroupName}</span>
            )}
          </p>
        )}
        <ul className={styles.specs}>
          {step.sets !== undefined && step.repetitions !== undefined && (
            <li>
              <Badge tone="info" icon={<Repeat size={12} />}>
                {t.setsByRepetitions(step.sets, step.repetitions)}
              </Badge>
            </li>
          )}
          {step.durationSeconds !== undefined && (
            <li>
              <Badge tone="info" icon={<Timer size={12} />}>
                {formatDuration(step.durationSeconds)}
              </Badge>
            </li>
          )}
          {step.restSeconds !== undefined && step.restSeconds > 0 && (
            <li>
              <Badge tone="neutral" icon={<Timer size={12} />}>
                {t.restValue(formatDuration(step.restSeconds))}
              </Badge>
            </li>
          )}
        </ul>
        {step.notes !== undefined && <p className={styles.notes}>{step.notes}</p>}
      </div>
    </article>
  );
}

/** Slim row for a warm-up, a rest or another step without an exercise. */
function BlockStep({ step }: { step: PlanBlockStep }) {
  return (
    <div className={`${styles.block} ${step.type === 'WARM_UP' ? styles.warmUp : ''}`}>
      <span className={styles.blockIcon} aria-hidden="true">
        {blockIcon(step.type)}
      </span>
      <span className={styles.blockName}>{blockName(step.type)}</span>
      {step.durationSeconds !== undefined && (
        <span className={styles.blockDuration}>{formatDuration(step.durationSeconds)}</span>
      )}
      {step.notes !== undefined && <p className={styles.notes}>{step.notes}</p>}
    </div>
  );
}

/** A circuit (or another group): header with rounds and rest, then its steps on a violet rail. */
function GroupStep({
  step,
  exercisesById,
}: {
  step: PlanGroupStep;
  exercisesById: ReadonlyMap<string, Exercise>;
}) {
  return (
    <section className={styles.group}>
      <header className={styles.groupHeader}>
        <span className={styles.blockIcon} aria-hidden="true">
          <Repeat size={18} />
        </span>
        <h3 className={styles.groupName}>{blockName(step.type)}</h3>
        <span className={styles.groupFacts}>
          {step.rounds !== undefined && (
            <Badge tone="info" compact>
              {t.roundsValue(step.rounds)}
            </Badge>
          )}
          {step.restBetweenRoundsSeconds !== undefined && (
            <Badge tone="neutral" compact>
              {t.restBetweenRoundsValue(formatDuration(step.restBetweenRoundsSeconds))}
            </Badge>
          )}
        </span>
      </header>
      {step.notes !== undefined && <p className={styles.notes}>{step.notes}</p>}
      <StepList steps={step.steps} exercisesById={exercisesById} nested />
    </section>
  );
}

function StepList({
  steps,
  exercisesById,
  nested = false,
}: {
  steps: readonly PlanStep[];
  exercisesById: ReadonlyMap<string, Exercise>;
  nested?: boolean;
}) {
  return (
    <ol className={`${styles.steps} ${nested ? styles.nested : ''}`}>
      {steps.map((step) => (
        <li key={step.key}>
          {step.kind === 'exercise' ? (
            <ExerciseStep step={step} exercisesById={exercisesById} />
          ) : step.kind === 'group' ? (
            <GroupStep step={step} exercisesById={exercisesById} />
          ) : (
            <BlockStep step={step} />
          )}
        </li>
      ))}
    </ol>
  );
}

/**
 * The routine as the client performs it: warm-ups, circuits, numbered exercise cards and rests.
 *
 * @remarks
 * Replaces the old exercises table and block tree, which showed the same
 * exercises twice. Shared by the trainer's routine detail and the client's
 * active routine.
 *
 * @param props - Plan steps and the exercise catalog.
 */
export function TrainingPlan({ steps, exercises }: TrainingPlanProps) {
  const exercisesById = new Map(exercises.map((exercise) => [exercise.id, exercise]));
  return <StepList steps={steps} exercisesById={exercisesById} />;
}
