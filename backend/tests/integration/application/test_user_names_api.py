"""HTTP contract tests for the bounded user-name lookup endpoint."""

from __future__ import annotations

import unittest

from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.adapters.routers.user_router import build_user_router
from app.application.dto.actor import ActorDTO
from app.domain.entities.user import User
from app.domain.value_objects.user_role import UserRole
from tests.unit.application.fakes.in_memory_user_repository import (
    InMemoryUserRepository,
)


class UserNamesApiTests(unittest.TestCase):
    """Tests for GET /api/v1/users/names?ids=... visibility rules."""

    def setUp(self) -> None:
        # Create a repository with users of all three roles
        self.repository = InMemoryUserRepository(
            [
                User(
                    name="Admin One",
                    email="admin@example.invalid",
                    password_hash="unused",
                    role=UserRole.ADMIN,
                    id_user=1,
                ),
                User(
                    name="Admin Two",
                    email="admin2@example.invalid",
                    password_hash="unused",
                    role=UserRole.ADMIN,
                    id_user=5,
                ),
                User(
                    name="Trainer One",
                    email="trainer1@example.invalid",
                    password_hash="unused",
                    role=UserRole.TRAINER,
                    id_user=2,
                ),
                User(
                    name="Trainer Two",
                    email="trainer2@example.invalid",
                    password_hash="unused",
                    role=UserRole.TRAINER,
                    id_user=6,
                ),
                User(
                    name="Client One",
                    email="client1@example.invalid",
                    password_hash="unused",
                    role=UserRole.CLIENT,
                    id_user=3,
                ),
                User(
                    name="Client Two",
                    email="client2@example.invalid",
                    password_hash="unused",
                    role=UserRole.CLIENT,
                    id_user=4,
                ),
                User(
                    name="Client Three",
                    email="client3@example.invalid",
                    password_hash="unused",
                    role=UserRole.CLIENT,
                    id_user=7,
                ),
            ]
        )

    def _make_client(self, actor: ActorDTO) -> TestClient:
        """Create a test client with the given actor."""
        app = FastAPI()

        async def get_repository():
            return self.repository

        app.include_router(
            build_user_router(lambda: actor, get_repository, lambda p: p),
            prefix="/api/v1",
        )
        return TestClient(app)

    # --- Admin visibility tests ---

    def test_admin_sees_all_roles(self) -> None:
        """Administrator can see users of any role."""
        actor = ActorDTO(id_user=1, role=UserRole.ADMIN)
        client = self._make_client(actor)

        response = client.get("/api/v1/users/names?ids=1,2,3,4,5,6,7,999")

        self.assertEqual(response.status_code, 200, response.text)
        data = response.json()
        self.assertEqual(len(data), 7)  # All 7 users (999 dropped)
        ids = [u["id_user"] for u in data]
        self.assertEqual(set(ids), {1, 2, 3, 4, 5, 6, 7})

    # --- Trainer visibility tests ---

    def test_trainer_sees_all_roles(self) -> None:
        """Trainer can see users of any role (admins, trainers, clients)."""
        actor = ActorDTO(id_user=2, role=UserRole.TRAINER)
        client = self._make_client(actor)

        response = client.get("/api/v1/users/names?ids=1,2,3,4,5,6,7,999")

        self.assertEqual(response.status_code, 200, response.text)
        data = response.json()
        self.assertEqual(len(data), 7)  # All 7 users (999 dropped)
        ids = [u["id_user"] for u in data]
        self.assertEqual(set(ids), {1, 2, 3, 4, 5, 6, 7})

    # --- Client visibility tests ---

    def test_client_sees_admins_and_trainers(self) -> None:
        """Client can see administrators and trainers."""
        actor = ActorDTO(id_user=3, role=UserRole.CLIENT)
        client = self._make_client(actor)

        # Request IDs: 1=admin, 2=trainer, 5=admin, 6=trainer
        response = client.get("/api/v1/users/names?ids=1,2,5,6")

        self.assertEqual(response.status_code, 200, response.text)
        data = response.json()
        self.assertEqual(len(data), 4)
        ids = [u["id_user"] for u in data]
        self.assertEqual(set(ids), {1, 2, 5, 6})

    def test_client_sees_own_account(self) -> None:
        """Client can see their own account."""
        actor = ActorDTO(id_user=3, role=UserRole.CLIENT)
        client = self._make_client(actor)

        response = client.get("/api/v1/users/names?ids=3")

        self.assertEqual(response.status_code, 200, response.text)
        data = response.json()
        self.assertEqual(len(data), 1)
        self.assertEqual(data[0]["id_user"], 3)
        self.assertEqual(data[0]["name"], "Client One")
        self.assertEqual(data[0]["role"], "CLIENT")

    def test_client_cannot_see_other_clients(self) -> None:
        """Client cannot see other clients' accounts."""
        actor = ActorDTO(id_user=3, role=UserRole.CLIENT)
        client = self._make_client(actor)

        # Request IDs: 3=self, 4=other client, 7=other client
        response = client.get("/api/v1/users/names?ids=3,4,7")

        self.assertEqual(response.status_code, 200, response.text)
        data = response.json()
        # Should only see self (id=3), not 4 or 7
        self.assertEqual(len(data), 1)
        self.assertEqual(data[0]["id_user"], 3)

    def test_client_mixed_request_filters_correctly(self) -> None:
        """Client requesting mixed IDs gets only allowed ones."""
        actor = ActorDTO(id_user=4, role=UserRole.CLIENT)
        client = self._make_client(actor)

        # Request: 1=admin, 2=trainer, 3=other client, 4=self, 5=admin, 7=other client
        response = client.get("/api/v1/users/names?ids=1,2,3,4,5,7")

        self.assertEqual(response.status_code, 200, response.text)
        data = response.json()
        # Should see: 1, 2, 4, 5 (admins, trainers, self) - NOT 3, 7 (other clients)
        self.assertEqual(len(data), 4)
        ids = [u["id_user"] for u in data]
        self.assertEqual(set(ids), {1, 2, 4, 5})

    # --- Validation tests ---

    def test_name_lookup_returns_existing_ids_once_in_request_order(self) -> None:
        """Existing test: returns existing IDs once, in request order."""
        actor = ActorDTO(id_user=1, role=UserRole.ADMIN)
        client = self._make_client(actor)

        response = client.get("/api/v1/users/names?ids=2,1,999,2")

        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(
            response.json(),
            [
                {"id_user": 2, "name": "Trainer One", "role": "TRAINER"},
                {"id_user": 1, "name": "Admin One", "role": "ADMIN"},
            ],
        )

    def test_name_lookup_rejects_non_positive_ids(self) -> None:
        """Existing test: rejects non-positive IDs."""
        actor = ActorDTO(id_user=1, role=UserRole.ADMIN)
        client = self._make_client(actor)

        response = client.get("/api/v1/users/names?ids=2,0")

        self.assertEqual(response.status_code, 422)

    def test_name_lookup_rejects_empty_ids(self) -> None:
        """Rejects empty ids parameter."""
        actor = ActorDTO(id_user=1, role=UserRole.ADMIN)
        client = self._make_client(actor)

        response = client.get("/api/v1/users/names?ids=")

        self.assertEqual(response.status_code, 422)

    def test_name_lookup_rejects_more_than_100_ids(self) -> None:
        """Rejects more than 100 IDs."""
        actor = ActorDTO(id_user=1, role=UserRole.ADMIN)
        client = self._make_client(actor)

        ids = ",".join(str(i) for i in range(1, 102))  # 101 IDs
        response = client.get(f"/api/v1/users/names?ids={ids}")

        self.assertEqual(response.status_code, 422)

    def test_name_lookup_rejects_non_integer_ids(self) -> None:
        """Rejects non-integer IDs."""
        actor = ActorDTO(id_user=1, role=UserRole.ADMIN)
        client = self._make_client(actor)

        response = client.get("/api/v1/users/names?ids=1,abc,2")

        self.assertEqual(response.status_code, 422)

    def test_unknown_ids_are_silently_dropped(self) -> None:
        """Unknown IDs are silently dropped (no error)."""
        actor = ActorDTO(id_user=1, role=UserRole.ADMIN)
        client = self._make_client(actor)

        response = client.get("/api/v1/users/names?ids=999,1,888")

        self.assertEqual(response.status_code, 200, response.text)
        data = response.json()
        self.assertEqual(len(data), 1)
        self.assertEqual(data[0]["id_user"], 1)

    def test_deactivated_accounts_are_included(self) -> None:
        """Deactivated accounts are still returned (they have historical data)."""
        # Add a deactivated user to the repository
        from app.domain.entities.user import User as UserEntity
        from tests.unit.application.fakes.in_memory_user_repository import InMemoryUserRepository

        deactivated_user = UserEntity(
            name="Deactivated User",
            email="deactivated@example.invalid",
            password_hash="unused",
            role=UserRole.TRAINER,
            id_user=10,
            active=False,
        )
        self.repository.save_sync(deactivated_user)

        actor = ActorDTO(id_user=1, role=UserRole.ADMIN)
        client = self._make_client(actor)

        response = client.get("/api/v1/users/names?ids=10")

        self.assertEqual(response.status_code, 200, response.text)
        data = response.json()
        self.assertEqual(len(data), 1)
        self.assertEqual(data[0]["id_user"], 10)
        self.assertEqual(data[0]["name"], "Deactivated User")


if __name__ == "__main__":
    unittest.main()