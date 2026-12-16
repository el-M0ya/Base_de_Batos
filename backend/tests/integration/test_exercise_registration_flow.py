"""Integration tests for exercise registration through the HTTP API."""

from __future__ import annotations

import asyncio
import uuid
from collections.abc import Iterator

# En Windows el loop por defecto (ProactorEventLoop) no es compatible con el
# modo asA-ncrono de psycopg, lo que provoca timeouts al inicializar el pool
# de pruebas. Forzamos el selector de eventos para todo el mA3dulo.
import os
if os.name == "nt":
    asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())

import psycopg
import pytest
from psycopg.rows import dict_row

try:
    from fastapi.testclient import TestClient

    from app.adapters.dependencies import get_current_actor
    from app.application.dto.actor import ActorDTO
    from app.domain.value_objects.user_role import UserRole
    from app.main import app
except (ModuleNotFoundError, RuntimeError) as error:
    pytest.skip(f"API prerequisites are unavailable: {error}", allow_module_level=True)

from backend.tests.integration.support import database


pytestmark = pytest.mark.integration


def _connection():
    return psycopg.connect(database._target_db_dsn(), row_factory=dict_row)


@pytest.fixture(scope="module", autouse=True)
def prepare_test_database() -> Iterator[None]:
    try:
        asyncio.run(database.create_test_database())
        asyncio.run(database.apply_schema_scripts())
    except (psycopg.Error, OSError) as error:
        pytest.skip(f"PostgreSQL test database is unavailable: {error}")
    yield
    try:
        asyncio.run(database.close_test_pool())
    except Exception:
        pass
    try:
        asyncio.run(database.drop_test_database())
    except Exception:
        pass


@pytest.fixture(autouse=True)
def prepare_test_pool() -> None:
    try:
        asyncio.run(database.get_test_pool())
    except (psycopg.Error, OSError) as error:
        pytest.skip(f"PostgreSQL test database is unavailable: {error}")


def _create_user(role: str) -> int:
    suffix = uuid.uuid4().hex
    with _connection() as connection, connection.cursor() as cursor:
        cursor.execute(
            """
            INSERT INTO app_user (name, email, password_hash, role)
            VALUES (%s, %s, %s, %s)
            RETURNING id_user
            """,
            (f"Integration {role}", f"{suffix}@example.com", "test", role),
        )
        user_id = cursor.fetchone()["id_user"]
        if role == "TRAINER":
            cursor.execute(
                "INSERT INTO trainer (id_trainer) VALUES (%s)", (user_id,)
            )
    return user_id


def _create_group() -> int:
    with _connection() as connection, connection.cursor() as cursor:
        cursor.execute(
            "INSERT INTO muscle_group (name) VALUES (%s) "
            "RETURNING id_muscle_group",
            (f"Integration group {uuid.uuid4().hex}",),
        )
        return cursor.fetchone()["id_muscle_group"]


def _cleanup(user_ids: list[int], group_ids: list[int]) -> None:
    with _connection() as connection, connection.cursor() as cursor:
        cursor.execute(
            "DELETE FROM exercise WHERE id_trainer_creator = ANY(%s)",
            (user_ids,),
        )
        cursor.execute("DELETE FROM trainer WHERE id_trainer = ANY(%s)", (user_ids,))
        cursor.execute("DELETE FROM app_user WHERE id_user = ANY(%s)", (user_ids,))
        cursor.execute(
            "DELETE FROM muscle_group WHERE id_muscle_group = ANY(%s)",
            (group_ids,),
        )


def _payload(group_id: int, name: str) -> dict[str, object]:
    return {
        "name": name,
        "exercise_type": "strength",
        "muscle_group_id": group_id,
    }


def _override_actor(user_id: int, role: UserRole):
    async def _actor() -> ActorDTO:
        return ActorDTO(id_user=user_id, role=role)
    return _actor


def test_trainer_creation_and_duplicate_conflict() -> None:
    trainer_id = _create_user("TRAINER")
    group_id = _create_group()
    app.dependency_overrides[get_current_actor] = _override_actor(trainer_id, UserRole.TRAINER)

    async def _run() -> None:
        # Reiniciar el pool de la app para que TestClient lo abra en su
        # propio event loop y evitar "The future belongs to a different loop".
        import app.infrastructure.persistence.connection as _db_conn

        _db_conn._pool = None

        try:
            with TestClient(app) as client:
                first = client.post(
                    "/api/v1/exercises", json=_payload(group_id, "Integration Press")
                )
                duplicate = client.post(
                    "/api/v1/exercises", json=_payload(group_id, "  integration  press ")
                )

            assert first.status_code == 201
            assert first.json()["trainer_id"] == trainer_id
            assert duplicate.status_code == 409
            assert duplicate.json()["code"] == "EXERCISE_DUPLICATE"
        finally:
            app.dependency_overrides.pop(get_current_actor, None)
            _cleanup([trainer_id], [group_id])

    asyncio.run(_run())


def test_administrator_cannot_create_exercise() -> None:
    admin_id = _create_user("ADMIN")
    group_id = _create_group()
    app.dependency_overrides[get_current_actor] = _override_actor(admin_id, UserRole.ADMIN)

    async def _run() -> None:
        # Reiniciar el pool de la app para que TestClient lo abra en su
        # propio event loop y evitar "The future belongs to a different loop".
        import app.infrastructure.persistence.connection as _db_conn

        _db_conn._pool = None

        try:
            with TestClient(app) as client:
                response = client.post(
                    "/api/v1/exercises", json=_payload(group_id, "Forbidden Press")
                )

            assert response.status_code == 403
            assert response.json()["code"] == "PERMISSION_DENIED"
        finally:
            app.dependency_overrides.pop(get_current_actor, None)
            _cleanup([admin_id], [group_id])

    asyncio.run(_run())


def test_register_without_token_returns_401() -> None:
    app.dependency_overrides.pop(get_current_actor, None)

    async def _run() -> None:
        import app.infrastructure.persistence.connection as _db_conn

        _db_conn._pool = None
        with TestClient(app) as client:
            response = client.post(
                "/api/v1/exercises",
                json=_payload(1, "No Auth Press"),
            )

        assert response.status_code == 401
        assert response.json()["code"] == "AUTHENTICATION_FAILED"

    asyncio.run(_run())
