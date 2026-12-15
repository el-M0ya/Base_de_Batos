import { Activity, Pencil } from 'lucide-react';
import { useAuth } from '../../shared/auth/useAuth';
import { Badge } from '../../shared/components/badges/Badge';
import { Button } from '../../shared/components/forms/Button';
import { ExerciseTypeLabel } from '../../shared/components/badges/ExerciseTypeLabel';
import { IntensityLabel } from '../../shared/components/badges/IntensityLabel';
import { EmptyState } from '../../shared/components/feedback/EmptyState';
import { LoadingState } from '../../shared/components/feedback/LoadingState';
import { RoundIcon } from '../../shared/components/identity/RoundIcon';
import { RecordCard } from '../../shared/components/lists/RecordCard';
import { RecordList } from '../../shared/components/lists/RecordList';
import { formatDate } from '../../shared/i18n/formatDate';
import { messages } from '../../shared/i18n/messages';
import type { Exercise } from '../../shared/types/exercise';

const t = messages.exercises.cards;

/** Props of the exercise cards. */
export interface ExerciseCardListProps {
  /** Exercises to display, already in the order to show (the PDF uses the same). */
  exercises: readonly Exercise[];
  /** Whether the catalog request is in progress. */
  isLoading: boolean;
  /** Names of the creating trainers by account id; may be empty. */
  creatorNames: ReadonlyMap<number, string>;
  /** Opens the reclassification form of an exercise. */
  onReclassify: (exercise: Exercise) => void;
}

/**
 * The exercise catalog as a column of cards, one below the other, on every screen.
 *
 * @remarks
 * Icon, name with the creator under it, the type and intensity labels
 * below followed by the muscle group as a soft lavender tag, and the
 * registration date in gray in the bottom-right corner. Only the trainer who
 * created an exercise may reclassify it, so only their cards get the "Reclasificar" button (its only
 * action, so a button instead of a "⋯" menu). The creator reads
 * "Creado por ti" on one's own exercises; otherwise the account name, or
 * "Entrenador #id" until names are available.
 *
 * @param props - List properties.
 */
export function ExerciseCardList({
  exercises,
  isLoading,
  creatorNames,
  onReclassify,
}: ExerciseCardListProps) {
  const { user } = useAuth();

  if (exercises.length === 0) {
    return isLoading ? (
      <LoadingState message={t.loading} />
    ) : (
      <EmptyState title={t.emptyTitle} description={t.emptyDescription} />
    );
  }

  /** Whether the signed-in trainer created this exercise. */
  function isOwn(exercise: Exercise): boolean {
    return user?.role === 'trainer' && String(exercise.trainerId) === String(user.id);
  }

  /** "Creado por …" line for an exercise. */
  function creatorText(exercise: Exercise): string {
    if (isOwn(exercise)) return t.createdByYou;
    const name = creatorNames.get(Number(exercise.trainerId));
    return t.createdBy(name ?? t.trainerFallback(exercise.trainerId));
  }

  return (
    <RecordList label={t.listLabel} count={t.count(exercises.length)}>
      {exercises.map((exercise) => (
        <RecordCard
          key={exercise.id}
          leading={<RoundIcon icon={Activity} />}
          title={exercise.name}
          subtitle={creatorText(exercise)}
          trailing={
            isOwn(exercise) ? (
              <Button
                variant="secondary"
                icon={<Pencil size={16} aria-hidden="true" />}
                aria-label={t.reclassifyLabel(exercise.name)}
                onClick={() => onReclassify(exercise)}
              >
                {t.reclassify}
              </Button>
            ) : undefined
          }
          note={
            exercise.registrationDate === undefined
              ? undefined
              : t.registered(formatDate(exercise.registrationDate))
          }
          details={
            <>
              <ExerciseTypeLabel type={exercise.exerciseType} />
              <IntensityLabel intensity={exercise.intensity} />
              {/* Lavender without a dot: a plain tag, not a status like the green chips. */}
              <Badge tone="info" dot={false}>
                {exercise.muscleGroupName}
              </Badge>
            </>
          }
        />
      ))}
    </RecordList>
  );
}
