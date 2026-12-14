import type { UserAccount } from '../../shared/types/users';
import { Badge } from '../../shared/components/badges/Badge';
import { EmptyState } from '../../shared/components/feedback/EmptyState';
import { LoadingState } from '../../shared/components/feedback/LoadingState';
import { Avatar } from '../../shared/components/identity/Avatar';
import { messages } from '../../shared/i18n/messages';
import { UserActions, type UserActionsProps } from './UserActions';
import { UserRoleLabel } from './UserRoleLabel';
import { formatStatus } from './userLabels';
import styles from './UserCardList.module.css';

const t = messages.users.cards;

/** Props of the account cards. */
export interface UserCardListProps extends Omit<UserActionsProps, 'user'> {
  /** Every account. */
  users: UserAccount[];
  /** `true` while loading or saving. */
  loading: boolean;
}

/**
 * Accounts sorted by name.
 *
 * @remarks
 * Spanish comparison that ignores case and accents ("Álvaro" next to "Alberto").
 */
function byName(users: readonly UserAccount[]): UserAccount[] {
  return [...users].sort(
    (a, b) => a.name.localeCompare(b.name, 'es', { sensitivity: 'base' }) || a.id - b.id,
  );
}

/**
 * The accounts as a column of cards, one below the other, on every screen.
 *
 * @remarks
 * Same look as the authorization and enrollment phone cards: avatar, name with the
 * email under it and the "⋯" menu on top; role and status below. Active is
 * the normal case, so only "Inactiva" gets a badge. While the first load runs
 * a spinner shows; later reloads keep the cards on screen.
 *
 * @param props - List properties.
 */
export function UserCardList({
  users,
  loading,
  onEdit,
  onResetPassword,
  onDeactivate,
}: UserCardListProps) {
  if (users.length === 0) {
    return loading ? (
      <LoadingState message={t.loading} />
    ) : (
      <EmptyState title={t.emptyTitle} description={t.emptyDescription} />
    );
  }

  return (
    <div className={styles.cards}>
      <p className={styles.count}>{t.count(users.length)}</p>
      <ul className={styles.list} aria-label={t.listLabel}>
        {byName(users).map((user) => (
          <li key={user.id} className={styles.card}>
            <div className={styles.cardHeader}>
              <Avatar />
              <div className={styles.titles}>
                <span className={styles.title}>{user.name}</span>
                <span className={styles.subtitle}>{user.email}</span>
              </div>
              <UserActions
                user={user}
                onEdit={onEdit}
                onResetPassword={onResetPassword}
                onDeactivate={onDeactivate}
              />
            </div>
            <div className={styles.details}>
              <UserRoleLabel role={user.role} />
              {user.status === 'inactive' && (
                <Badge tone="neutral" compact>
                  {formatStatus(user.status)}
                </Badge>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
