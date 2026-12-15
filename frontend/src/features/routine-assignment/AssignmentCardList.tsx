import { RoutineStatusBadge } from '../../shared/components/badges/RoutineStatusBadge';
import { ProgramIcon } from '../../shared/components/identity/ProgramIcon';
import { RecordCard } from '../../shared/components/lists/RecordCard';
import { RecordList } from '../../shared/components/lists/RecordList';
import { messages } from '../../shared/i18n/messages';
import type { AssignmentRow } from './api/types';
import { validityText } from './components/validityText';

const t = messages.routineAssignment;

/** Sorts the assignments by routine number, like the table it replaces ("#998" before "#1001"). */
function byRoutine(assignments: readonly AssignmentRow[]): AssignmentRow[] {
  return [...assignments].sort((a, b) => Number(a.routineId) - Number(b.routineId));
}

/** Props of the assignment cards. */
export interface AssignmentCardListProps {
  /** Active assignments of the selected client. */
  assignments: readonly AssignmentRow[];
}

/**
 * A client's active assignments as a column of cards, one below the other, on every screen.
 *
 * @remarks
 * Program icon, the routine name with its id and program under it, and the period in
 * gray in the bottom-right corner. Approved is the normal case, so only other
 * routine statuses get a badge on the right. Without the routine data (the
 * routine list failed) the program and badge are left out. Read-only: the
 * backend has no endpoints to change or close an assignment, so there is no
 * "⋯" menu.
 *
 * @param props - List properties.
 */
export function AssignmentCardList({ assignments }: AssignmentCardListProps) {
  return (
    <RecordList label={t.cards.listLabel} count={t.heading(assignments.length)}>
      {byRoutine(assignments).map(({ id, routineId, routine, startDate, endDate }) => (
        <RecordCard
          key={id}
          leading={<ProgramIcon />}
          title={routine?.name ?? messages.routineName.fallback(routineId)}
          subtitle={[messages.routineName.reference(routineId), routine?.programName]
            .filter((part) => part !== undefined)
            .join(' · ')}
          trailing={
            routine !== undefined && routine.status !== 'APPROVED' ? (
              <RoutineStatusBadge status={routine.status} />
            ) : undefined
          }
          note={validityText(startDate, endDate)}
        />
      ))}
    </RecordList>
  );
}
