import { EmptyState } from '../../shared/components/feedback/EmptyState';
import { Button } from '../../shared/components/forms/Button';
import { ButtonLink } from '../../shared/components/forms/ButtonLink';
import { LoadingState } from '../../shared/components/feedback/LoadingState';
import { ProgramIcon } from '../../shared/components/identity/ProgramIcon';
import { RecordCard } from '../../shared/components/lists/RecordCard';
import { RecordList } from '../../shared/components/lists/RecordList';
import { formatDate } from '../../shared/i18n/formatDate';
import { messages } from '../../shared/i18n/messages';
import type { RoutineSummary } from '../../shared/types/routine';
import styles from './RoutineReviewCardList.module.css';

const t = messages.routineReview;

/** Props for the pending routine cards. */
export interface RoutineReviewCardListProps {
  /** Pending routines in the order returned by the review query. */
  routines: readonly RoutineSummary[];
  /** Whether the pending-routine query is in progress. */
  isLoading: boolean;
  /** Whether the current user can open a review decision. */
  canValidate: boolean;
  /** Names of the trainers who created these routines. */
  creatorNames: ReadonlyMap<number, string>;
  /** Names of the programs the routines belong to. */
  programNames: ReadonlyMap<number, string>;
  /** Opens the review decision for one routine. */
  onReview: (routine: RoutineSummary) => void;
}

/**
 * Displays pending routines as one card per routine.
 *
 * @remarks
 * Keeps the review queue's existing order and action while replacing the
 * desktop table with the same card layout on every screen size. Every card
 * here is pending review, so it shows no status badge.
 *
 * @param props - Pending-routine list properties.
 */
export function RoutineReviewCardList({
  routines,
  isLoading,
  canValidate,
  creatorNames,
  programNames,
  onReview,
}: RoutineReviewCardListProps) {
  if (routines.length === 0) {
    return isLoading ? (
      <LoadingState message={t.cards.loading} />
    ) : (
      <EmptyState title={t.cards.emptyTitle} description={t.cards.emptyDescription} />
    );
  }

  return (
    <RecordList label={t.cards.listLabel} count={t.cards.count(routines.length)}>
      {routines.map((routine) => {
        const program =
          programNames.get(routine.idWorkoutProgram) ??
          messages.routineDetail.programReference(String(routine.idWorkoutProgram));
        const creator =
          creatorNames.get(routine.idTrainerCreator) ??
          messages.routineDetail.trainerReference(String(routine.idTrainerCreator));

        return (
          <RecordCard
            key={routine.id}
            leading={<ProgramIcon programId={routine.idWorkoutProgram} />}
            title={routine.name}
            eyebrow={program}
            subtitle={[
              messages.routineName.reference(String(routine.id)),
              messages.routineDetail.createdBy(creator),
            ].join(' · ')}
            trailing={
              <span className={styles.actions}>
                <ButtonLink
                  to={`/routines/${routine.id}`}
                  variant="secondary"
                  aria-label={t.list.viewRoutineLabel(routine.name)}
                >
                  {t.list.viewRoutine}
                </ButtonLink>
                <Button variant="primary" onClick={() => onReview(routine)} disabled={!canValidate}>
                  {t.list.auditRoutine}
                </Button>
              </span>
            }
            note={messages.routineList.createdOn(formatDate(routine.creationDate))}
          />
        );
      })}
    </RecordList>
  );
}
