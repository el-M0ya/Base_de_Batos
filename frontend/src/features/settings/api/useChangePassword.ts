import { useMutation } from '@tanstack/react-query';
import { ApiError } from '../../../shared/api/apiError';
import { authApi } from '../../../shared/auth/authApi';
import { useAuth } from '../../../shared/auth/useAuth';

/** What the change password form sends. */
export interface ChangePasswordInput {
  /** Password the user signs in with now. */
  currentPassword: string;
  /** Password to use from now on. */
  newPassword: string;
}

/**
 * Changes the password of the signed-in account.
 *
 * @remarks
 * A mutation of the session's own account through the shared auth API (real
 * or mock). The token stays valid, so the user stays signed in. Nothing is
 * cached about the password, so no query is invalidated afterwards.
 *
 * @returns The TanStack Query mutation.
 */
export function useChangePassword() {
  const { token } = useAuth();
  return useMutation({
    mutationFn: ({ currentPassword, newPassword }: ChangePasswordInput) => {
      // The page only renders with a session; this keeps the types honest.
      if (token === null) return Promise.reject(new ApiError(401, 'There is no session.'));
      return authApi.changePassword(token, currentPassword, newPassword);
    },
  });
}
