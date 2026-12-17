/**
 * Hook to read and manage user accounts (E4-06).
 *
 * @remarks
 * Wraps the users API chosen by `getUsersApi()`, so components depend on this
 * hook and not on the mock or real implementation. It keeps the loading,
 * data and error state; `*View` components receive everything through props.
 */
import { useState, useEffect } from 'react';
import { getUsersApi } from './usersApiSelector';
import { getApiErrorMessage } from './apiErrorMessage';
import type { CreateUserInput, UpdateUserInput, UserAccount } from '../../../shared/types/users';
import { messages } from '../../../shared/i18n/messages';

const errorTexts = messages.users.errors;

/**
 * Value returned by `useUsers`.
 */
export interface UseUsersReturn {
  /** User accounts. */
  users: UserAccount[];
  /** `true` while loading or saving. */
  loading: boolean;
  /** Error of the last operation, or `null`. */
  error: string | null;
  /** Reloads the list from the API. */
  reload: () => Promise<void>;
  /** Creates an account. */
  createUser: (input: CreateUserInput) => Promise<UserAccount | null>;
  /** Changes an existing account. */
  updateUser: (id: number, input: UpdateUserInput) => Promise<UserAccount | null>;
  /** Deactivates an account (soft delete). */
  deactivateUser: (id: number) => Promise<boolean>;
  /** Reactivates a deactivated account. */
  reactivateUser: (id: number) => Promise<boolean>;
}

/**
 * Hook to read and manage user accounts.
 *
 * @returns State and operations to manage the accounts.
 */
export function useUsers(): UseUsersReturn {
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** Loads the account list from the API. */
  async function loadUsers(): Promise<void> {
    setLoading(true);
    setError(null);
    try {
      const result = await getUsersApi().listUsers();
      if (result.ok) {
        setUsers(result.data);
      } else {
        setError(getApiErrorMessage(result) ?? errorTexts.loadFailed);
      }
    } catch {
      setError(errorTexts.loadFailed);
    } finally {
      setLoading(false);
    }
  }

  // Loads the accounts on mount.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadUsers();
  }, []);

  async function createUser(input: CreateUserInput): Promise<UserAccount | null> {
    setLoading(true);
    setError(null);
    try {
      const result = await getUsersApi().createUser(input);
      if (result.ok) {
        setUsers((prev) => [...prev, result.data]);
        return result.data;
      }
      setError(getApiErrorMessage(result) ?? errorTexts.createFailed);
      return null;
    } catch {
      setError(errorTexts.createFailed);
      return null;
    } finally {
      setLoading(false);
    }
  }

  async function updateUser(id: number, input: UpdateUserInput): Promise<UserAccount | null> {
    setLoading(true);
    setError(null);
    try {
      const result = await getUsersApi().updateUser(id, input);
      if (result.ok) {
        setUsers((prev) => prev.map((u) => (u.id === id ? result.data : u)));
        return result.data;
      }
      setError(getApiErrorMessage(result) ?? errorTexts.updateFailed);
      return null;
    } catch {
      setError(errorTexts.updateFailed);
      return null;
    } finally {
      setLoading(false);
    }
  }

  async function deactivateUser(id: number): Promise<boolean> {
    setLoading(true);
    setError(null);
    try {
      const result = await getUsersApi().deactivateUser(id);
      if (result.ok) {
        setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, status: 'inactive' } : u)));
        return true;
      }
      setError(getApiErrorMessage(result) ?? errorTexts.deactivateFailed);
      return false;
    } catch {
      setError(errorTexts.deactivateFailed);
      return false;
    } finally {
      setLoading(false);
    }
  }

  async function reactivateUser(id: number): Promise<boolean> {
    setLoading(true);
    setError(null);
    try {
      const result = await getUsersApi().reactivateUser(id);
      if (result.ok) {
        setUsers((prev) => prev.map((u) => (u.id === id ? result.data : u)));
        return true;
      }
      setError(getApiErrorMessage(result) ?? errorTexts.reactivateFailed);
      return false;
    } catch {
      setError(errorTexts.reactivateFailed);
      return false;
    } finally {
      setLoading(false);
    }
  }

  return {
    users,
    loading,
    error,
    reload: loadUsers,
    createUser,
    updateUser,
    deactivateUser,
    reactivateUser,
  };
}
