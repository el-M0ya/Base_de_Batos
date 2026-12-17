/**
 * Container of the user list (E4-06).
 *
 * @remarks
 * Joins `useUsers` (data) with `UsersView` (presentation) and opens the
 * create and edit dialogs. Only the administrator reaches it (the route guard
 * in `app/routes.tsx` enforces it).
 */
import { useState } from 'react';
import { Modal } from '../../shared/components/feedback/Modal';
import { ConfirmModal } from '../../shared/components/feedback/ConfirmModal';
import { useUsers } from './api/useUsers';
import { ResetPasswordContainer } from './ResetPasswordContainer';
import { UserFormContainer } from './UserFormContainer';
import { UsersView } from './UsersView';
import type { UserAccount } from '../../shared/types/users';
import { messages } from '../../shared/i18n/messages';

const t = messages.users;
const common = messages.common;

/**
 * Container of the user list.
 *
 * @remarks
 * "Crear cuenta" and "Editar" open `UserFormContainer` in a modal, like the
 * Sedes screen; "Restablecer contraseña" opens `ResetPasswordContainer`.
 * Each form saves through the API on its own: after creating or editing, the
 * dialog closes and the list reloads; after a reset, a green notice confirms
 * it (nothing in the list changes).
 */
export function UsersContainer() {
  const { users, loading, error, reload, deactivateUser, reactivateUser } = useUsers();

  const [editingUser, setEditingUser] = useState<UserAccount | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [resettingUser, setResettingUser] = useState<UserAccount | null>(null);
  const [deactivatingUser, setDeactivatingUser] = useState<UserAccount | null>(null);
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

  /** Opens the deactivation confirmation for the selected user. */
  function handleDeactivateClick(user: UserAccount) {
    setDeactivatingUser(user);
  }

  /** Confirms the deactivation and calls the API. */
  async function handleDeactivateConfirm() {
    if (deactivatingUser === null) return;
    await deactivateUser(deactivatingUser.id);
    setDeactivatingUser(null);
  }

  /** Reactivates the account right away and confirms it on the page. */
  async function handleReactivate(user: UserAccount) {
    setNotice(null);
    if (await reactivateUser(user.id)) {
      setNotice(t.reactivated(user.name));
    }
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
        onDeactivate={handleDeactivateClick}
        onReactivate={(user) => void handleReactivate(user)}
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

      <ConfirmModal
        isOpen={deactivatingUser !== null}
        onClose={() => setDeactivatingUser(null)}
        title={t.deactivate.title}
        messageBefore={common.confirm.before}
        itemName={deactivatingUser?.name ?? ''}
        messageAfter={common.confirm.after}
        onConfirm={handleDeactivateConfirm}
        confirmLabel={t.deactivateButton}
        confirmTone="danger"
      />
    </>
  );
}
