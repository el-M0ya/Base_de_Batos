"""Integration tests for authentication endpoints."""

from __future__ import annotations

import unittest
from datetime import date

from fastapi.testclient import TestClient

from app.adapters.dependencies import (
    get_authorisation_repository,
    get_password_hasher,
    get_token_service,
    get_user_repository,
)
from app.application.ports.password_hasher import PasswordHasher
from app.application.ports.token_service import TokenService
from app.domain.entities.user import User
from app.domain.value_objects.user_role import UserRole
from app.infrastructure.security.jwt_token_service import JwtTokenService
from app.main import app
from tests.unit.application.fakes.in_memory_authorisation_repository import (
    InMemoryAuthorisationRepository,
)
from tests.unit.application.fakes.in_memory_user_repository import InMemoryUserRepository


class _PlainHasher(PasswordHasher):
    def hash(self, password: str) -> str:
        return f"hashed::{password}"

    def verify(self, password: str, password_hash: str) -> bool:
        return password_hash == f"hashed::{password}"


class AuthApiIntegrationTests(unittest.TestCase):
    def setUp(self) -> None:
        self.users = InMemoryUserRepository(
            [
                User(
                    id_user=1,
                    name="Client User",
                    email="client@example.com",
                    password_hash="hashed::old-secret",
                    role=UserRole.CLIENT,
                    active=True,
                )
            ]
        )
        self.authorisations = InMemoryAuthorisationRepository([])
        self.tokens: TokenService = JwtTokenService(
            secret_key="test-secret-key-with-at-least-32-chars",
            expire_minutes=30,
        )
        self.hasher = _PlainHasher()

        app.dependency_overrides[get_user_repository] = lambda: self.users
        app.dependency_overrides[get_authorisation_repository] = lambda: self.authorisations
        app.dependency_overrides[get_token_service] = lambda: self.tokens
        app.dependency_overrides[get_password_hasher] = lambda: self.hasher
        self.client = TestClient(app)

    def tearDown(self) -> None:
        self.client.close()
        app.dependency_overrides.clear()

    def _login(self, *, password: str = "old-secret") -> str:
        response = self.client.post(
            "/api/v1/auth/login",
            json={"email": "client@example.com", "password": password},
        )
        self.assertEqual(response.status_code, 200)
        return response.json()["access_token"]

    def test_change_password_updates_own_account(self) -> None:
        token = self._login()

        response = self.client.post(
            "/api/v1/auth/change-password",
            headers={"Authorization": f"Bearer {token}"},
            json={"current_password": "old-secret", "new_password": "new-secret-123"},
        )

        self.assertEqual(response.status_code, 204)

        old_login = self.client.post(
            "/api/v1/auth/login",
            json={"email": "client@example.com", "password": "old-secret"},
        )
        new_login = self.client.post(
            "/api/v1/auth/login",
            json={"email": "client@example.com", "password": "new-secret-123"},
        )
        self.assertEqual(old_login.status_code, 401)
        self.assertEqual(new_login.status_code, 200)

    def test_change_password_rejects_wrong_current_password(self) -> None:
        token = self._login()

        response = self.client.post(
            "/api/v1/auth/change-password",
            headers={"Authorization": f"Bearer {token}"},
            json={"current_password": "bad-secret", "new_password": "new-secret-123"},
        )

        self.assertEqual(response.status_code, 400)
        body = response.json()
        self.assertEqual(body["code"], "INVALID_CURRENT_PASSWORD")
        self.assertEqual(body["message"], "The current password is incorrect.")

    def test_change_password_requires_authentication(self) -> None:
        response = self.client.post(
            "/api/v1/auth/change-password",
            json={"current_password": "old-secret", "new_password": "new-secret-123"},
        )

        self.assertEqual(response.status_code, 401)


if __name__ == "__main__":
    unittest.main()

