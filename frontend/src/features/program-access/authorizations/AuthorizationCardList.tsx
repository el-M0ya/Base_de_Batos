import { Avatar } from '../../../shared/components/identity/Avatar';
import { RecordCard } from '../../../shared/components/lists/RecordCard';
import { RecordList } from '../../../shared/components/lists/RecordList';
import { formatDate } from '../../../shared/i18n/formatDate';
import { messages } from '../../../shared/i18n/messages';
import { sortAlphabetically } from '../../../shared/utils/sortAlphabetically';
import type { TrainerAuthorization } from '../api/types';
import { AuthorizationActions } from './AuthorizationActions';
import { PermissionChips } from './PermissionChips';

const t = messages.programAccess.authorizations;

/** Writes the validity period, e.g. "1 sept 2026 – 31 ago 2027" or "Desde 1 sept 2026". */
function validityText({ startDate, endDate }: TrainerAuthorization): string {
  const start = formatDate(startDate);
  return endDate === null
    ? t.validity.openEnded(start)
    : t.validity.range(start, formatDate(endDate));
}

/**
 * Sorts by trainer, then by program, like the table it replaces.
 *
 * @remarks
 * Sorting by program first and then by trainer gives that order because the
 * sort is stable: authorizations of the same trainer keep the program order.
 */
function byTrainerAndProgram(authorizations: readonly TrainerAuthorization[]) {
  return sortAlphabetically(
    sortAlphabetically(authorizations, (authorization) => authorization.programName),
    (authorization) => authorization.trainerName,
  );
}

/** Props of the authorization cards. */
export interface AuthorizationCardListProps {
  /** Authorizations to display. */
  authorizations: readonly TrainerAuthorization[];
  /** Opens the edit form of an authorization. */
  onEdit: (authorization: TrainerAuthorization) => void;
  /** Asks to confirm the deletion of an authorization. */
  onDelete: (authorization: TrainerAuthorization) => void;
}

/**
 * The authorizations as a column of cards, one below the other, on every screen.
 *
 * @remarks
 * Avatar, trainer with the program under it and the "⋯" menu on top, the
 * validity period in gray under the menu, and the permission chips below.
 * Sorted by trainer and then by program.
 *
 * @param props - List properties.
 */
export function AuthorizationCardList({
  authorizations,
  onEdit,
  onDelete,
}: AuthorizationCardListProps) {
  return (
    <RecordList label={t.cards.listLabel} count={t.cards.count(authorizations.length)}>
      {byTrainerAndProgram(authorizations).map((authorization) => (
        <RecordCard
          key={`${authorization.trainerId}-${authorization.programId}`}
          leading={<Avatar />}
          title={authorization.trainerName}
          subtitle={authorization.programName}
          trailing={
            <AuthorizationActions
              authorization={authorization}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          }
          note={validityText(authorization)}
          details={<PermissionChips scope={authorization.scope} />}
        />
      ))}
    </RecordList>
  );
}
