import { BicepsFlexed } from 'lucide-react';
import { RowActions } from '../../shared/components/actions/RowActions';
import { EmptyState } from '../../shared/components/feedback/EmptyState';
import { LoadingState } from '../../shared/components/feedback/LoadingState';
import { RoundIcon } from '../../shared/components/identity/RoundIcon';
import { RecordCard } from '../../shared/components/lists/RecordCard';
import { RecordList } from '../../shared/components/lists/RecordList';
import { messages } from '../../shared/i18n/messages';
import type { MuscleGroup } from '../../shared/types/muscleGroup';
import { sortAlphabetically } from '../../shared/utils/sortAlphabetically';

const t = messages.muscleGroups.cards;

/**
 * Writes the creation timestamp as "15 ene 2026".
 *
 * @remarks
 * Not `formatDate`: that one is for `YYYY-MM-DD` days and formats in UTC,
 * while `createdAt` is a full timestamp whose day is the local one.
 */
const createdFormatter = new Intl.DateTimeFormat('es', { dateStyle: 'medium' });

/** Props of the muscle-group cards. */
export interface MuscleGroupCardListProps {
  /** Every muscle group. */
  groups: readonly MuscleGroup[];
  /** Whether the catalog request is in progress. */
  isLoading: boolean;
  /** Opens the edit form for a group. */
  onEdit: (group: MuscleGroup) => void;
  /** Starts the delete flow for a group. */
  onDelete: (group: MuscleGroup) => void;
}

/**
 * The muscle groups as a column of cards, one below the other, on every screen.
 *
 * @remarks
 * Biceps icon, name with the description under it (the description is
 * optional, so it may be missing) and the "⋯" menu (Editar, Eliminar) on top;
 * the creation date in gray below when the backend sends one. Sorted by name,
 * like the table it replaces.
 *
 * @param props - List properties.
 */
export function MuscleGroupCardList({
  groups,
  isLoading,
  onEdit,
  onDelete,
}: MuscleGroupCardListProps) {
  if (groups.length === 0) {
    return isLoading ? (
      <LoadingState message={t.loading} />
    ) : (
      <EmptyState title={t.emptyTitle} description={t.emptyDescription} />
    );
  }

  return (
    <RecordList label={t.listLabel} count={t.count(groups.length)}>
      {sortAlphabetically(groups, (group) => group.name).map((group) => (
        <RecordCard
          key={group.id}
          leading={<RoundIcon icon={BicepsFlexed} />}
          title={group.name}
          subtitle={group.description === '' ? undefined : group.description}
          trailing={
            <RowActions
              label={messages.common.rowActions(group.name)}
              onEdit={() => onEdit(group)}
              onDelete={() => onDelete(group)}
            />
          }
          note={
            group.createdAt === undefined
              ? undefined
              : t.created(createdFormatter.format(new Date(group.createdAt)))
          }
        />
      ))}
    </RecordList>
  );
}
