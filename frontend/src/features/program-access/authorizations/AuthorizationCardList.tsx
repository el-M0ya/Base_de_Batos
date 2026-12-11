import { Avatar } from '../../../shared/components/identity/Avatar';
import { formatDate } from '../../../shared/i18n/formatDate';
import { messages } from '../../../shared/i18n/messages';
import type { TrainerAuthorization } from '../api/types';
import styles from '../components/ProgramAccessCards.module.css';
import { AuthorizationActions } from './AuthorizationActions';
import { PermissionChips } from './PermissionChips';

const t = messages.programAccess.authorizations.cards;

/** Props of the authorization cards. */
export interface AuthorizationCardListProps {
  /** Authorizations to display, already sorted by trainer and program. */
  authorizations: readonly TrainerAuthorization[];
  /** Opens the edit form of an authorization. */
  onEdit: (authorization: TrainerAuthorization) => void;
  /** Asks to confirm the deletion of an authorization. */
  onDelete: (authorization: TrainerAuthorization) => void;
}

/**
 * Phone layout of the authorizations: one card each (movil_view prototype).
 *
 * @remarks
 * Shows the same data as `AuthorizationTable`: avatar, trainer and program at
 * the top with the "⋯" menu, the permission chips, and a strip with the start
 * and end dates. The count above the cards replaces the table's caption.
 *
 * @param props - List properties.
 */
export function AuthorizationCardList({
  authorizations,
  onEdit,
  onDelete,
}: AuthorizationCardListProps) {
  return (
    <div className={styles.cards}>
      <p className={styles.count}>{t.count(authorizations.length)}</p>
      <ul className={styles.list} aria-label={t.listLabel}>
        {authorizations.map((authorization) => (
          <li key={`${authorization.trainerId}-${authorization.programId}`} className={styles.card}>
            <div className={styles.cardHeader}>
              <Avatar />
              <div className={styles.titles}>
                <span className={styles.title}>{authorization.trainerName}</span>
                <span className={styles.subtitle}>{authorization.programName}</span>
              </div>
              <AuthorizationActions
                authorization={authorization}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            </div>
            <PermissionChips scope={authorization.scope} />
            <p className={styles.meta}>
              <span>
                {t.start}: <strong>{formatDate(authorization.startDate)}</strong>
              </span>
              <span>
                {t.end}:{' '}
                <strong>
                  {authorization.endDate === null ? t.noEnd : formatDate(authorization.endDate)}
                </strong>
              </span>
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
