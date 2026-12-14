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
import { useUsers } from './api/useUsers';
import { UserFormContainer } from './UserFormContainer';
import { UsersView } from './UsersView';
import type { UserAccount } from '../../shared/types/users';
import { messages } from '../../shared/i18n/messages';

const t = messages.users;

/**
 * Container of the user list.
 *
 * @remarks
 * "Crear cuenta" and "Editar" open `UserFormContainer` in a modal, like the
 * Sedes screen. The form saves through the API on its own, so once it saves
 * the dialog closes and the list reloads.
 */
export function UsersContainer() {
  const { users, loading, error, reload, deactivateUser } = useUsers();

  const [editingUser, setEditingUser] = useState<UserAccount | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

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

  async function handleDeactivate(id: number) {
    if (!window.confirm(t.deactivateConfirm)) {
      return;
    }
    await deactivateUser(id);
  }

  return (
    <>
      <UsersView
        users={users}
        loading={loading}
        error={error}
        onReload={reload}
        onDeactivate={handleDeactivate}
        onEdit={setEditingUser}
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
    </>
  );
}
