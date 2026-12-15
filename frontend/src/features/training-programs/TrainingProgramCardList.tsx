import { RowActions } from '../../shared/components/actions/RowActions';
import { BadgeList } from '../../shared/components/badges/BadgeList';
import { EmptyState } from '../../shared/components/feedback/EmptyState';
import { LoadingState } from '../../shared/components/feedback/LoadingState';
import { ProgramIcon } from '../../shared/components/identity/ProgramIcon';
import { RecordCard } from '../../shared/components/lists/RecordCard';
import { RecordList } from '../../shared/components/lists/RecordList';
import { messages } from '../../shared/i18n/messages';
import type { MuscleGroup } from '../../shared/types/muscleGroup';
import { sortAlphabetically } from '../../shared/utils/sortAlphabetically';
import type { TrainingProgram } from './api/types';
import { programMuscleGroups } from './programMuscleGroups';

const t = messages.trainingPrograms.cards;

/** Props of the training-program cards. */
export interface TrainingProgramCardListProps {
  /** Every program. */
  programs: readonly TrainingProgram[];
  /** Muscle-group catalog, to name each program's groups. */
  muscleGroups: readonly MuscleGroup[];
  /** Whether the catalog request is in progress. */
  isLoading: boolean;
  /** Opens the edit form for a program. */
  onEdit: (program: TrainingProgram) => void;
  /** Starts the delete flow for a program. */
  onDelete: (program: TrainingProgram) => void;
}

/**
 * The training programs as a column of cards, one below the other, on every screen.
 *
 * @remarks
 * Program icon, name with the objective under it and the "⋯" menu (Editar,
 * Eliminar) on top; the covered muscle groups below as green chips. When the
 * group names are not available, the gray count ("3 grupos musculares") takes
 * the chips' place in the bottom-right corner. Sorted by name, like the table
 * it replaces.
 *
 * @param props - List properties.
 */
export function TrainingProgramCardList({
  programs,
  muscleGroups,
  isLoading,
  onEdit,
  onDelete,
}: TrainingProgramCardListProps) {
  if (programs.length === 0) {
    return isLoading ? (
      <LoadingState message={t.loading} />
    ) : (
      <EmptyState title={t.emptyTitle} description={t.emptyDescription} />
    );
  }

  return (
    <RecordList label={t.listLabel} count={t.count(programs.length)}>
      {sortAlphabetically(programs, (program) => program.name).map((program) => {
        const groups = programMuscleGroups(program, muscleGroups);
        return (
          <RecordCard
            key={program.id}
            leading={<ProgramIcon />}
            title={program.name}
            subtitle={program.objective}
            trailing={
              <RowActions
                label={messages.common.rowActions(program.name)}
                onEdit={() => onEdit(program)}
                onDelete={() => onDelete(program)}
              />
            }
            note={groups === null ? t.muscleGroupCount(program.muscleGroupIds.length) : undefined}
            details={
              groups !== null && groups.length > 0 ? (
                <BadgeList label={t.muscleGroupsLabel(program.name)} items={groups} />
              ) : undefined
            }
          />
        );
      })}
    </RecordList>
  );
}
