import { CalendarDays, ClipboardList, UserRound } from 'lucide-react';
import { formatDate } from '../../../shared/i18n/formatDate';
import { messages } from '../../../shared/i18n/messages';
import type { MuscleGroup } from '../../../shared/types/muscleGroup';
import type { UserRole } from '../../../shared/types/roles';
import type { Routine } from '../../../shared/types/routine';
import type { Exercise } from '../../../shared/types/exercise';
import { TrainingSessionsSection } from '../../training-sessions/TrainingSessionsSection';
import { RoutineHero, type RoutineHeroFact } from '../components/RoutineHero';
import { RoutineOverview } from '../components/RoutineOverview';
import styles from './ClientAssignedRoutineView.module.css';

const t = messages.routineDetail;
const pageText = messages.clientAssignedRoutine;

interface ClientAssignedRoutineViewProps {
  routine: Routine;
  /** Name of the trainer who created the routine, when the lookup returned it. */
  creatorName: string | undefined;
  /** Dates of the active assignment, when it was found. */
  assignmentPeriod?: { startDate: string; endDate: string | null } | undefined;
  /** Active assignment identifier, for the next session-registration layer. */
  activeAssignmentId?: string | null;
  assignmentStatus?: 'loading' | 'error' | 'ready' | undefined;
  onAssignmentRetry?: (() => void) | undefined;
  isAssignmentRetrying?: boolean;
  role?: UserRole | undefined;
  exercises: Exercise[];
  muscleGroups: MuscleGroup[];
}

/** Presents the client's assigned routine without trainer-only actions or history. */
export function ClientAssignedRoutineView({
  routine,
  creatorName,
  assignmentPeriod,
  activeAssignmentId,
  assignmentStatus,
  onAssignmentRetry,
  isAssignmentRetrying,
  role,
  exercises,
  muscleGroups,
}: ClientAssignedRoutineViewProps) {
  const facts: RoutineHeroFact[] = [
    { icon: <ClipboardList size={16} />, text: t.title(String(routine.id)) },
    {
      icon: <UserRound size={16} />,
      text: t.createdBy(creatorName ?? t.trainerReference(String(routine.idTrainerCreator))),
    },
  ];
  if (assignmentPeriod !== undefined) {
    facts.push({
      icon: <CalendarDays size={16} />,
      text:
        assignmentPeriod.endDate === null
          ? pageText.activeSince(formatDate(assignmentPeriod.startDate))
          : pageText.activeBetween(
              formatDate(assignmentPeriod.startDate),
              formatDate(assignmentPeriod.endDate),
            ),
    });
  }

  return (
    <main className={styles.page}>
      <RoutineHero
        eyebrow={pageText.assignedRoutine}
        title={pageText.title}
        status={routine.status}
        facts={facts}
      />

      <RoutineOverview routine={routine} exercises={exercises} muscleGroups={muscleGroups} />

      {role === 'client' && (
        <TrainingSessionsSection
          assignmentId={activeAssignmentId}
          assignmentStatus={assignmentStatus}
          onAssignmentRetry={onAssignmentRetry}
          isAssignmentRetrying={isAssignmentRetrying}
          role={role}
        />
      )}
    </main>
  );
}
