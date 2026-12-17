/**
 * Presentational user list (E4-06).
 *
 * @remarks
 * Receives everything through props: it does not call the API. The accounts
 * are a column of cards (`UserCardList`) on every screen size; there is no
 * table. `UsersContainer` provides the data and the handlers.
 */
import { Plus } from 'lucide-react';
import type { UserAccount } from '../../shared/types/users';
import { Alert } from '../../shared/components/feedback/Alert';
import { Button } from '../../shared/components/forms/Button';
import { messages } from '../../shared/i18n/messages';
import { UserCardList } from './UserCardList';
import styles from './UsersView.module.css';

/**
 * Props of `UsersView`.
 */
export interface UsersViewProps {
  /** Every account. */
  users: UserAccount[];
  /** `true` while loading or saving. */
  loading: boolean;
  /** Error text, or `null`. */
  error: string | null;
  /** Confirmation of the last action (e.g. a password reset), or `null`. */
  notice: string | null;
  /** Hides the confirmation. */
  onDismissNotice: () => void;
  /** Reloads the list. */
  onReload: () => void;
  /** Opens the deactivation confirmation for an account. */
  onDeactivate: (user: UserAccount) => void;
  /** Reactivates a deactivated account. */
  onReactivate: (user: UserAccount) => void;
  /** Opens the edit dialog. */
  onEdit: (user: UserAccount) => void;
  /** Opens the "Restablecer contraseña" dialog. */
  onResetPassword: (user: UserAccount) => void;
  /** Opens the create account dialog. */
  onCreate: () => void;
}

/**
 * User list.
 */
export function UsersView({
  users,
  loading,
  error,
  notice,
  onDismissNotice,
  onReload,
  onDeactivate,
  onReactivate,
  onEdit,
  onResetPassword,
  onCreate,
}: UsersViewProps) {
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>{messages.common.adminEyebrow}</p>
          <h1 className={styles.title}>{messages.users.title}</h1>
          <p className={styles.subtitle}>{messages.users.subtitle}</p>
        </div>
        <Button icon={<Plus size={18} aria-hidden="true" />} onClick={onCreate}>
          {messages.users.createButton}
        </Button>
      </header>

      {error && <Alert onDismiss={onReload}>{error}</Alert>}
      {notice && (
        <Alert variant="success" onDismiss={onDismissNotice}>
          {notice}
        </Alert>
      )}

      <section className={styles.content}>
        {(!error || users.length > 0) && (
          <UserCardList
            users={users}
            loading={loading}
            onEdit={onEdit}
            onResetPassword={onResetPassword}
            onDeactivate={onDeactivate}
            onReactivate={onReactivate}
          />
        )}{' '}
      </section>
    </main>
  );
}
