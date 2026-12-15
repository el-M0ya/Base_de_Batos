"""Use case: change the authenticated user's password."""

from __future__ import annotations

from app.application.dto.auth_dto import ChangePasswordInputDTO, UserSessionDTO
from app.application.exceptions import (
    AuthenticationFailed,
    InvalidCurrentPassword,
    InvalidInput,
)
from app.application.ports.password_hasher import PasswordHasher
from app.domain.repositories.user_repository import UserRepository


class ChangePasswordUseCase:
    """Change the current user's password after verifying the current one.

    The operation always targets the authenticated session's own account.
    """

    def __init__(
        self,
        user_repository: UserRepository,
        password_hasher: PasswordHasher,
    ) -> None:
        self._users = user_repository
        self._passwords = password_hasher

    async def execute(
        self,
        session: UserSessionDTO,
        input_dto: ChangePasswordInputDTO,
    ) -> None:
        user = await self._users.get_by_id(session.id_user)
        if user is None or not user.active:
            # Session resolution already guards this, but keep the use case safe.
            raise AuthenticationFailed("The authenticated user is not available.")

        if not self._passwords.verify(input_dto.current_password, user.password_hash):
            raise InvalidCurrentPassword()

        if self._passwords.verify(input_dto.new_password, user.password_hash):
            raise InvalidInput("The new password must be different from the current password.")

        user.password_hash = self._passwords.hash(input_dto.new_password)
        await self._users.update(user)
