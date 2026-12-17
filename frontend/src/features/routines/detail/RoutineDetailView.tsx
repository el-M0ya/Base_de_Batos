import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRightLeft, CalendarDays, Hash, Send, UserRound } from 'lucide-react';
import { Alert } from '../../../shared/components/feedback/Alert';
import { Button } from '../../../shared/components/forms/Button';
import { EmptyState } from '../../../shared/components/feedback/EmptyState';
import { ErrorState } from '../../../shared/components/feedback/ErrorState';
import { LoadingState } from '../../../shared/components/feedback/LoadingState';
import { formatDate } from '../../../shared/i18n/formatDate';
import { messages } from '../../../shared/i18n/messages';
import type { MuscleGroup } from '../../../shared/types/muscleGroup';
import type { Routine, RoutineValidation } from '../../../shared/types/routine';
import type { Exercise } from '../../../shared/types/exercise';
import { RoutineHero } from '../components/RoutineHero';
import { RoutineOverview } from '../components/RoutineOverview';
import { RoutineValidationHistory } from './RoutineValidationHistory';
import styles from './RoutineDetailView.module.css';

const t = messages.routineDetail;

/** "Enviar a revisión" for a draft, or "Reenviar a revisión" for a rejected routine. */
export interface RoutineSubmitAction {
  /** `submit` for a draft, `resubmit` for a rejected routine; it picks the texts. */
  kind: 'submit' | 'resubmit';
  /** Sends the routine to review. */
  onSubmit: () => void;
  /** Whether that request is running. */
  isSubmitting: boolean;
  /** Whether it was sent from this page; the button then gives way to a confirmation. */
  isSubmitted: boolean;
  /** Message of a failed submission, or `undefined`. */
  error: string | undefined;
}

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
  /** State of the routine itself; it decides the whole page. */
  state: 'loading' | 'error' | 'not-found' | 'ready';
  onRetry: () => void;
  isRetrying?: boolean;
  /** State of the review history; a failure only affects its panel. */
  historyState?: 'loading' | 'error' | 'ready';
  onRetryHistory?: () => void;
  isRetryingHistory?: boolean;
  /** "Enviar a revisión" / "Reenviar a revisión", only when the user may send it; omitted otherwise. */
  submit?: RoutineSubmitAction | undefined;
}

/** Presents a routine to a trainer: header, key numbers, mix, muscle groups, plan and reviews. */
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
  historyState = 'ready',
  onRetryHistory,
  isRetryingHistory = false,
  submit,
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

  const creatorName =
    accountNames.get(routine.idTrainerCreator) ??
    t.trainerReference(String(routine.idTrainerCreator));

  return (
    <main className={styles.page}>
      <Link to="/routines" className={styles.back}>
        <ArrowLeft size={16} aria-hidden="true" />
        {t.back}
      </Link>

      <RoutineHero
        eyebrow={programName ?? t.programReference(String(routine.idWorkoutProgram))}
        title={routine.name}
        status={routine.status}
        facts={[
          { icon: <Hash size={16} />, text: messages.routineName.reference(String(routine.id)) },
          { icon: <UserRound size={16} />, text: t.createdBy(creatorName) },
          { icon: <CalendarDays size={16} />, text: formatDate(routine.creationDate) },
        ]}
      >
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
        {submit !== undefined &&
          (submit.isSubmitted ? (
            <Alert variant="success">
              {submit.kind === 'resubmit'
                ? messages.routineSubmit.resubmitDone
                : messages.routineSubmit.done}
            </Alert>
          ) : (
            <div className={styles.submit}>
              {submit.error !== undefined && <Alert>{submit.error}</Alert>}
              {submit.kind === 'resubmit' && (
                <p className={styles.submitHint}>{messages.routineSubmit.resubmitHint}</p>
              )}
              <Button
                onClick={submit.onSubmit}
                isLoading={submit.isSubmitting}
                icon={<Send size={18} />}
              >
                {submit.kind === 'resubmit'
                  ? messages.routineSubmit.resubmitButton
                  : messages.routineSubmit.button}
              </Button>
            </div>
          ))}
      </RoutineHero>

      <RoutineOverview
        routine={routine}
        exercises={exercises}
        muscleGroups={muscleGroups}
        history={{
          title: t.panels.validations,
          content:
            historyState === 'loading' ? (
              <LoadingState message={t.validationsLoading} />
            ) : historyState === 'error' ? (
              <ErrorState
                description={t.validationsError}
                onRetry={onRetryHistory}
                isRetrying={isRetryingHistory}
              />
            ) : (
              <RoutineValidationHistory validations={validations} reviewerNames={accountNames} />
            ),
        }}
      />
    </main>
  );
}
