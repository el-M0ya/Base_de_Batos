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
    def setUp(self) -> None:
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
                    name="Trainer Two",
                    email="trainer@example.invalid",
                    password_hash="unused",
                    role=UserRole.TRAINER,
                    id_user=2,
                ),
            ]
        )
        app = FastAPI()

        def get_actor() -> ActorDTO:
            return ActorDTO(id_user=1, role=UserRole.ADMIN)

        async def get_repository():
            return self.repository

        app.include_router(
            build_user_router(get_actor, get_repository, lambda password: password),
            prefix="/api/v1",
        )
        self.client = TestClient(app)

    def tearDown(self) -> None:
        self.client.close()

    def test_name_lookup_returns_existing_ids_once_in_request_order(self) -> None:
        response = self.client.get("/api/v1/users/names?ids=2,1,999,2")

        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(
            response.json(),
            [
                {"id_user": 2, "name": "Trainer Two", "role": "TRAINER"},
                {"id_user": 1, "name": "Admin One", "role": "ADMIN"},
            ],
        )

    def test_name_lookup_rejects_non_positive_ids(self) -> None:
        response = self.client.get("/api/v1/users/names?ids=2,0")

        self.assertEqual(response.status_code, 422)


if __name__ == "__main__":
    unittest.main()
