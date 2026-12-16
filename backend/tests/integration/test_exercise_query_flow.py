"""Integration tests for exercise persistence, filtering and ordering."""

from __future__ import annotations

import asyncio
import os
import uuid
from collections.abc import Iterator

# En Windows el loop por defecto (ProactorEventLoop) no es compatible con el
# modo asA-ncrono de psycopg, lo que provoca timeouts al inicializar el pool
# de pruebas. Forzamos el selector de eventos para todo el mA3dulo.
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
    # Forzar que la app use la base de datos de pruebas. El ciclo de vida de
    # TestClient (init_db_pool / close_db_pool) abre y cierra su propio pool
    # en el mismo event loop de anyio, en lugar de reusar el pool que se
    # abrA-a con asyncio.run en otro loop, lo que provocaba
    # "ValueError: The future belongs to a different loop" al cerrar.
    # Nota: se usa os.environ (no el fixture monkeypatch, que es
    # function-scoped y no es inyectable aquA- por ser scope="module").
    os.environ["POSTGRES_HOST"] = database._settings.host
    os.environ["POSTGRES_PORT"] = str(database._settings.port)
    os.environ["POSTGRES_DB"] = database._settings.name
    os.environ["POSTGRES_USER"] = database._settings.user
    os.environ["POSTGRES_PASSWORD"] = database._settings.password.get_secret_value()

    try:
        # Limpiar estado previo si la BD de pruebas ya existe (p. ej. por una
        # ejecuciA3n anterior que no hizo teardown limpio), para que
        # create_test_database() parta de una BD vacA-a y apply_schema_scripts()
        # no falle con DuplicateTable.
        with open("debug_fixture.txt", "a") as f:
            f.write("PASO1: antes de drop_test_database\n")
        asyncio.run(database.drop_test_database())
        with open("debug_fixture.txt", "a") as f:
            f.write("PASO2: despues de drop_test_database (OK)\n")
        asyncio.run(database.create_test_database())
        with open("debug_fixture.txt", "a") as f:
            f.write("PASO3: despues de create_test_database (OK)\n")
        asyncio.run(database.apply_schema_scripts())
        with open("debug_fixture.txt", "a") as f:
            f.write("PASO4: despues de apply_schema_scripts (OK)\n")
    except (psycopg.Error, OSError) as error:
        with open("debug_fixture.txt", "a") as f:
            f.write(f"ERROR: port={database._settings.port} host={database._settings.host} name={database._settings.name} err={type(error).__name__}: {error}\n")
        raise
    yield
    async def _teardown() -> None:
        try:
            await database.close_test_pool()
        except Exception:
            # El pool se abriA3 en un event loop distinto (prepare_test_pool
            # usa asyncio.run por test). Cerrarlo desde este loop en Windows
            # lanza "The future belongs to a different loop"; no dejamos que
            # el teardown falle el mA3dulo por ello.
            pass
        await database.drop_test_database()

    try:
        asyncio.run(_teardown())
    except Exception:
        # El teardown nunca debe hacer fallar la sesiA3n de pruebas.
        pass


@pytest.fixture(autouse=True)
def prepare_test_pool() -> None:
    try:
        asyncio.run(database.get_test_pool())
    except (psycopg.Error, OSError) as error:
        pytest.skip(f"PostgreSQL test database is unavailable: {error}")


def _seed() -> tuple[int, int, int]:
    suffix = uuid.uuid4().hex
    with _connection() as connection, connection.cursor() as cursor:
        cursor.execute(
            """
            INSERT INTO app_user (name, email, password_hash, role)
            VALUES ('Integration Trainer', %s, 'test', 'TRAINER')
            RETURNING id_user
            """,
            (f"{suffix}@example.com",),
        )
        trainer_id = cursor.fetchone()["id_user"]
        cursor.execute("INSERT INTO trainer (id_trainer) VALUES (%s)", (trainer_id,))
        cursor.execute(
            "INSERT INTO muscle_group (name) VALUES (%s), (%s) "
            "RETURNING id_muscle_group",
            (f"Query group A {suffix}", f"Query group B {suffix}"),
        )
        groups = [row["id_muscle_group"] for row in cursor.fetchall()]
    return trainer_id, groups[0], groups[1]


def _cleanup(trainer_id: int, group_ids: tuple[int, int]) -> None:
    with _connection() as connection, connection.cursor() as cursor:
        cursor.execute(
            "DELETE FROM exercise WHERE id_trainer_creator = %s", (trainer_id,)
        )
        cursor.execute("DELETE FROM trainer WHERE id_trainer = %s", (trainer_id,))
        cursor.execute("DELETE FROM app_user WHERE id_user = %s", (trainer_id,))
        cursor.execute(
            "DELETE FROM muscle_group WHERE id_muscle_group = ANY(%s)",
            (list(group_ids),),
        )


def _payload(group_id: int, name: str, exercise_type: str) -> dict[str, object]:
    return {
        "name": name,
        "exercise_type": exercise_type,
        "muscle_group_id": group_id,
    }


def _override_actor(user_id: int, role: UserRole):
    async def _actor() -> ActorDTO:
        return ActorDTO(id_user=user_id, role=role)
    return _actor


def test_listing_filters_and_same_name_in_another_group() -> None:
    trainer_id, first_group, second_group = _seed()
    app.dependency_overrides[get_current_actor] = _override_actor(trainer_id, UserRole.TRAINER)

    async def _run() -> None:
        # Reiniciar el pool de la app para que TestClient lo abra en su
        # propio event loop y evitar "The future belongs to a different loop".
        import app.infrastructure.persistence.connection as _db_conn

        _db_conn._pool = None

        try:
            with TestClient(app) as client:
                first = client.post(
                    "/api/v1/exercises",
                    json=_payload(first_group, "Shared Exercise", "strength"),
                )
                second = client.post(
                    "/api/v1/exercises",
                    json=_payload(second_group, "Shared Exercise", "cardio"),
                )
                filtered = client.get(
                    "/api/v1/exercises",
                    params={"muscle_group_id": first_group, "order_by": "name"},
                )

            assert first.status_code == 201
            assert second.status_code == 201
            assert filtered.status_code == 200
            assert [item["name"] for item in filtered.json()] == ["Shared Exercise"]
            assert filtered.json()[0]["muscle_group_id"] == first_group
        finally:
            app.dependency_overrides.pop(get_current_actor, None)
            _cleanup(trainer_id, (first_group, second_group))

    asyncio.run(_run())
