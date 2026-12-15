"""Unit tests for the change-password use case."""

from __future__ import annotations

import pathlib
import sys
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))

from fakes.fake_security_services import FakePasswordHasher
from fakes.in_memory_user_repository import InMemoryUserRepository

from app.application.dto.actor import CapabilitiesDTO
from app.application.dto.auth_dto import ChangePasswordInputDTO, UserSessionDTO
from app.application.exceptions import (
    AuthenticationFailed,
    InvalidCurrentPassword,
    InvalidInput,
)
from app.application.use_cases.change_password import ChangePasswordUseCase
from app.domain.entities.user import User
from app.domain.value_objects.user_role import UserRole


def _user(*, user_id: int = 1, active: bool = True) -> User:
    return User(
        id_user=user_id,
        name="Test User",
        email="user@example.com",
        password_hash="fake:old-secret",
        role=UserRole.CLIENT,
        active=active,
    )


def _session(*, user_id: int = 1, active: bool = True) -> UserSessionDTO:
    return UserSessionDTO(
        id_user=user_id,
        email="user@example.com",
        role=UserRole.CLIENT,
        capabilities=CapabilitiesDTO(can_generate=False, can_validate=False),
        active=active,
    )


class ChangePasswordUseCaseTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self) -> None:
        self.users = InMemoryUserRepository([_user()])
        self.hasher = FakePasswordHasher()
        self.use_case = ChangePasswordUseCase(self.users, self.hasher)

    async def test_changes_password_for_authenticated_user(self) -> None:
        await self.use_case.execute(
            _session(),
            ChangePasswordInputDTO(
                current_password="old-secret",
                new_password="new-secret-123",
            ),
        )

        updated = await self.users.get_by_id(1)
        assert updated is not None
        self.assertEqual(updated.password_hash, "fake:new-secret-123")
        self.assertTrue(self.hasher.verify("new-secret-123", updated.password_hash))

    async def test_rejects_incorrect_current_password(self) -> None:
        with self.assertRaises(InvalidCurrentPassword):
            await self.use_case.execute(
                _session(),
                ChangePasswordInputDTO(
                    current_password="wrong-password",
                    new_password="new-secret-123",
                ),
            )

        updated = await self.users.get_by_id(1)
        assert updated is not None
        self.assertEqual(updated.password_hash, "fake:old-secret")

    async def test_rejects_same_new_password(self) -> None:
        with self.assertRaises(InvalidInput):
            await self.use_case.execute(
                _session(),
                ChangePasswordInputDTO(
                    current_password="old-secret",
                    new_password="old-secret",
                ),
            )

    async def test_rejects_missing_user(self) -> None:
        with self.assertRaises(AuthenticationFailed):
            await self.use_case.execute(
                _session(user_id=999),
                ChangePasswordInputDTO(
                    current_password="old-secret",
                    new_password="new-secret-123",
                ),
            )
