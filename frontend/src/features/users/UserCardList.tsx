import type { UserAccount } from '../../shared/types/users';
import { Badge } from '../../shared/components/badges/Badge';
import { EmptyState } from '../../shared/components/feedback/EmptyState';
import { LoadingState } from '../../shared/components/feedback/LoadingState';
import { Avatar } from '../../shared/components/identity/Avatar';
import { RecordCard } from '../../shared/components/lists/RecordCard';
import { RecordList } from '../../shared/components/lists/RecordList';
import { messages } from '../../shared/i18n/messages';
import { sortAlphabetically } from '../../shared/utils/sortAlphabetically';
import { UserActions, type UserActionsProps } from './UserActions';
import { UserRoleLabel } from './UserRoleLabel';
import { formatStatus } from './userLabels';

const t = messages.users.cards;

/** Props of the account cards. */
export interface UserCardListProps extends Omit<UserActionsProps, 'user'> {
  /** Every account. */
  users: UserAccount[];
  /** `true` while loading or saving. */
  loading: boolean;
}

/**
 * The accounts as a column of cards, one below the other, on every screen.
 *
 * @remarks
 * Avatar, name with the email under it and the "⋯" menu on top; role and
 * status below. Sorted by name. Active is the normal case, so only "Inactiva"
 * gets a badge. While the first load runs a spinner shows; later reloads keep
 * the cards on screen.
 *
 * @param props - List properties.
 */
export function UserCardList({
  users,
  loading,
  onEdit,
  onResetPassword,
  onDeactivate,
  onReactivate,
}: UserCardListProps) {
  if (users.length === 0) {
    return loading ? (
      <LoadingState message={t.loading} />
    ) : (
      <EmptyState title={t.emptyTitle} description={t.emptyDescription} />
    );
  }

  return (
    <RecordList label={t.listLabel} count={t.count(users.length)}>
      {sortAlphabetically(users, (user) => user.name).map((user) => (
        <RecordCard
          key={user.id}
          leading={<Avatar />}
          title={user.name}
          subtitle={user.email}
          trailing={
            <UserActions
              user={user}
              onEdit={onEdit}
              onResetPassword={onResetPassword}
              onDeactivate={onDeactivate}
              onReactivate={onReactivate}
            />
          }
          details={
            <>
              <UserRoleLabel role={user.role} />
              {user.status === 'inactive' && (
                <Badge tone="neutral" compact>
                  {formatStatus(user.status)}
                </Badge>
              )}
            </>
          }
        />
      ))}
    </RecordList>
  );
}
