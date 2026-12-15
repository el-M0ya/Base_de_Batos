import { ListCard } from '../../../shared/components/lists/ListCard';
import { ProgramIcon } from '../../../shared/components/identity/ProgramIcon';
import { RecordList } from '../../../shared/components/lists/RecordList';
import { RoutineStatusBadge } from '../../../shared/components/badges/RoutineStatusBadge';
import { formatDate } from '../../../shared/i18n/formatDate';
import { messages } from '../../../shared/i18n/messages';
import type { RoutineSummary } from '../../../shared/types/routine';

const t = messages.routines.creator;
const routineDetail = messages.routineDetail;
const routineList = messages.routineList;

/** Props for the creator routine cards. */
export interface RoutineCreatorCardListProps {
  /** Routines created by the authenticated trainer, newest first. */
  routines: readonly RoutineSummary[];
  /** Names of the trainers who created these routines (falls back to "Entrenador #id"). */
  creatorNames: ReadonlyMap<number, string>;
  /** Names of the programs the routines belong to (falls back to "Programa #id"). */
  programNames: ReadonlyMap<number, string>;
}

/**
 * Displays the creator's routines as clickable cards linking to the detail page.
 *
 * @remarks
 * Uses the same card layout as the trainer's routine list (features/routines/list).
 * Each card links to /routines/:id where the "Reenviar para revisión" button
 * appears for REJECTED routines (per the Option 2 design decision).
 *
 * @param props - Creator routine list properties.
 */
export function RoutineCreatorCardList({
  routines,
  creatorNames,
  programNames,
}: RoutineCreatorCardListProps) {
  return (
    <RecordList label={t.cards.listLabel} count={t.cards.count(routines.length)}>
      {routines.map((routine) => {
        const creator =
          creatorNames.get(routine.idTrainerCreator) ??
          routineDetail.trainerReference(String(routine.idTrainerCreator));

        return (
          <ListCard
            key={routine.id}
            to={`/routines/${routine.id}`}
            leading={<ProgramIcon programId={routine.idWorkoutProgram} />}
            title={routine.name}
            eyebrow={
              programNames.get(routine.idWorkoutProgram) ??
              routineDetail.programReference(String(routine.idWorkoutProgram))
            }
            meta={[
              messages.routineName.reference(String(routine.id)),
              routineDetail.createdBy(creator),
            ]}
            trailing={<RoutineStatusBadge status={routine.status} size="large" hideLabel />}
            note={routineList.createdOn(formatDate(routine.creationDate))}
          />
        );
      })}
    </RecordList>
  );
}
