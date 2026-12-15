/**
 * Container of the user list (E4-06).
 *
 * @remarks
 * Joins `useUsers` (data) with `UsersView` (presentation) and opens the
 * create, edit, reset password and deactivate dialogs. Only the administrator
 * reaches it (the route guard in `app/routes.tsx` enforces it).
 */
import { useState } from 'react';
import { Modal } from '../../shared/components/feedback/Modal';
import { Button } from '../../shared/components/forms/Button';
import { useUsers } from './api/useUsers';
import { ResetPasswordContainer } from './ResetPasswordContainer';
import { UserFormContainer } from './UserFormContainer';
import { UsersView } from './UsersView';
import type { UserAccount } from '../../shared/types/users';
import { messages } from '../../shared/i18n/messages';
import styles from './UsersContainer.module.css';

const t = messages.users;
const common = messages.common;

/**
 * Container of the user list.
 *
 * @remarks
 * "Crear cuenta" and "Editar" open `UserFormContainer` in a modal, like the
 * Sedes screen; "Restablecer contraseña" opens `ResetPasswordContainer`.
 * "Desactivar" opens a confirmation modal, like the delete modals in Sedes
 * and Programas. Each form saves through the API on its own: after creating
 * or editing, the dialog closes and the list reloads; after a reset or
 * deactivation, a green notice confirms it (nothing in the list changes
 * visually because the status badge updates through the reload).
 */
export function UsersContainer() {
  const { users, loading, error, reload, deactivateUser } = useUsers();

  const [editingUser, setEditingUser] = useState<UserAccount | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [resettingUser, setResettingUser] = useState<UserAccount | null>(null);
  const [deactivatingUser, setDeactivatingUser] = useState<UserAccount | undefined>();
  const [notice, setNotice] = useState<string | null>(null);

  /** Closes the create dialog and shows the new account in the list. */
  function handleCreated() {
    setIsCreateOpen(false);
    void reload();
  }

  /** Closes the edit dialog and shows the saved changes in the list. */
  function handleEdited() {
    setEditingUser(null);
    void reload();
  }

  /** Closes the reset dialog and confirms the change on the page. */
  function handlePasswordReset(user: UserAccount) {
    setResettingUser(null);
    setNotice(t.resetPassword.done(user.name));
  }

  /** Opens the deactivation confirmation modal. */
  function handleDeactivate(user: UserAccount) {
    setDeactivatingUser(user);
  }

  /** Confirms deactivation and reloads the list. */
  async function confirmDeactivate() {
    if (deactivatingUser === undefined) return;
    await deactivateUser(deactivatingUser.id);
    setDeactivatingUser(undefined);
    setNotice(t.deactivateConfirmDone(deactivatingUser.name));
  }

  return (
    <>
      <UsersView
        users={users}
        loading={loading}
        error={error}
        notice={notice}
        onDismissNotice={() => setNotice(null)}
        onReload={reload}
        onDeactivate={handleDeactivate}
        onEdit={setEditingUser}
        onResetPassword={setResettingUser}
        onCreate={() => setIsCreateOpen(true)}
      />

      <Modal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title={t.form.createTitle}
      >
        <UserFormContainer onCancel={() => setIsCreateOpen(false)} onSaved={handleCreated} />
      </Modal>

      <Modal
        isOpen={editingUser !== null}
        onClose={() => setEditingUser(null)}
        title={t.form.editTitle}
      >
        {editingUser !== null && (
          <UserFormContainer
            key={editingUser.id}
            account={editingUser}
            onCancel={() => setEditingUser(null)}
            onSaved={handleEdited}
          />
        )}
      </Modal>

      <Modal
        isOpen={resettingUser !== null}
        onClose={() => setResettingUser(null)}
        title={t.resetPassword.title}
      >
        {resettingUser !== null && (
          <ResetPasswordContainer
            key={resettingUser.id}
            account={resettingUser}
            onCancel={() => setResettingUser(null)}
            onSaved={() => handlePasswordReset(resettingUser)}
          />
        )}
      </Modal>

      <Modal
        isOpen={deactivatingUser !== undefined}
        onClose={() => setDeactivatingUser(undefined)}
        title={t.delete.title}
        footer={
          <div className={styles.confirmActions}>
            <Button variant="secondary" onClick={() => setDeactivatingUser(undefined)}>
              {common.cancel}
            </Button>
            <Button
              onClick={() => void confirmDeactivate()}
              isLoading={loading}
              className={styles.deleteButton}
            >
              {t.deactivateButton}
            </Button>
          </div>
        }
      >
        {common.deleteConfirm.before}
        <strong>{deactivatingUser?.name}</strong>
        {common.deleteConfirm.after}
      </Modal>
    </>
  );
}