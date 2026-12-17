"""Integration tests for the adjustment request and resolution API (E8-07).

Covers HTTP -> application -> PostgreSQL for the adjustment workflow:
creating a request, resolving it, and the main error cases.
"""

from __future__ import annotations

import asyncio
import unittest
from contextlib import AsyncExitStack
from datetime import date
from typing import Optional

from fastapi.testclient import TestClient
from psycopg import AsyncConnection
from psycopg_pool import AsyncConnectionPool

from backend.tests.integration.base import IntegrationTestCase
from backend.tests.integration.support.builders import (
    build_client,
    build_trainer,
    build_user,
    build_workout_program,
)
from backend.tests.integration.support.database import (
    _target_db_dsn,
    get_test_pool,
)
from app.adapters.dependencies import (
    get_current_actor,
    get_transaction_manager,
)
from app.application.dto.actor import ActorDTO
from app.application.ports.transaction_manager import TransactionManager
from app.domain.value_objects.user_role import UserRole
from app.infrastructure.persistence.transaction import PsqlTransactionManager
from app.main import app

import psycopg

CLIENT_ID = 2001
TRAINER_ID = 2002
OTHER_TRAINER_ID = 2003
PROGRAM_ID = 601
ROUTINE_ID = 701
RESULTING_ROUTINE_ID = 702
REQUEST_DATE = date(2026, 6, 1)
RESPONSE_DATE = date(2026, 6, 5)


class _TestPoolTransactionManager(TransactionManager):
    """Transaction manager that borrows connections from the test pool."""

    def __init__(self, pool: AsyncConnectionPool) -> None:
        self._pool = pool
        self._connection: Optional[AsyncConnection] = None
        self._stack: Optional[AsyncExitStack] = None

    async def __aenter__(self) -> "TransactionManager":
        self._stack = AsyncExitStack()
        self._connection = await self._stack.enter_async_context(
            self._pool.connection()
        )
        return self

    async def __aexit__(self, exc_type, exc_val, exc_tb) -> None:
        if self._stack is None:
            return
        stack = self._stack
        self._stack = None
        self._connection = None
        await stack.__aexit__(exc_type, exc_val, exc_tb)

    def connection(self) -> Optional[AsyncConnection]:
        return self._connection


def _connect() -> psycopg.Connection:
    """Open an autocommit connection to the dedicated test database."""
    return psycopg.connect(_target_db_dsn(), autocommit=True)


def _execute(sql: str, params: tuple = ()) -> None:
    """Run a statement that does not need a result."""
    conn = _connect()
    try:
        with conn.cursor() as cursor:
            cursor.execute(sql, params)
    finally:
        conn.close()


def _fetch_one(sql: str, params: tuple = ()) -> tuple:
    """Run a query and return its first row."""
    conn = _connect()
    try:
        with conn.cursor() as cursor:
            cursor.execute(sql, params)
            row = cursor.fetchone()
            if row is None:
                raise AssertionError("the query returned no rows")
            return row
    finally:
        conn.close()


class AdjustmentsApiIntegrationTests(IntegrationTestCase):
    """HTTP -> application -> PostgreSQL tests for adjustment endpoints."""

    @classmethod
    def setUpClass(cls) -> None:
        super().setUpClass()
        cls._test_pool = asyncio.run(get_test_pool())

    def transaction_manager(self) -> TransactionManager:
        """Use the test pool instead of the application-wide pool."""
        return _TestPoolTransactionManager(self._test_pool)

    def setUp(self) -> None:
        super().setUp()
        self._seed_common_data()
        self.client = TestClient(app)
        self._install_overrides(ActorDTO(id_user=CLIENT_ID, role=UserRole.CLIENT))

    def tearDown(self) -> None:
        app.dependency_overrides.clear()

    # ------------------------------------------------------------------
    # Seeding
    # ------------------------------------------------------------------

    def _seed_common_data(self) -> None:
        """Insert users, trainer/client profiles, program, routine, assignment."""
        # Site.
        _execute(
            "INSERT INTO site (id_site, name, address) VALUES (%s, %s, %s)",
            (1, "Gimnasio Central", "Av. Siempre Viva 123"),
        )

        # Client user + profile.
        _execute(
            """
            INSERT INTO app_user (id_user, name, email, password_hash, role)
            VALUES (%s, %s, %s, %s, %s)
            """,
            (CLIENT_ID, "Cliente Ajuste", "cliente.ajuste@ejemplo.com", "hash", "CLIENT"),
        )
        _execute(
            "INSERT INTO client (id_client, age, id_site) VALUES (%s, %s, %s)",
            (CLIENT_ID, 30, 1),
        )

        # Trainer user + profile.
        _execute(
            """
            INSERT INTO app_user (id_user, name, email, password_hash, role)
            VALUES (%s, %s, %s, %s, %s)
            """,
            (TRAINER_ID, "Entrenador Ajuste", "entrenador.ajuste@ejemplo.com", "hash", "TRAINER"),
        )
        _execute(
            "INSERT INTO trainer (id_trainer, specialty) VALUES (%s, %s)",
            (TRAINER_ID, "GENERAL"),
        )

        # Other trainer (for mismatch / permission tests).
        _execute(
            """
            INSERT INTO app_user (id_user, name, email, password_hash, role)
            VALUES (%s, %s, %s, %s, %s)
            """,
            (OTHER_TRAINER_ID, "Otro Entrenador", "otro.ajuste@ejemplo.com", "hash", "TRAINER"),
        )
        _execute(
            "INSERT INTO trainer (id_trainer, specialty) VALUES (%s, %s)",
            (OTHER_TRAINER_ID, "GENERAL"),
        )

        # Workout program.
        build_workout_program(id_workout_program=PROGRAM_ID)

        # Trainer authorisation for the program.
        _execute(
            """
            INSERT INTO authorises (
                id_trainer, id_workout_program, can_generate, can_validate,
                start_date, end_date
            ) VALUES (%s, %s, TRUE, TRUE, %s, NULL)
            """,
            (TRAINER_ID, PROGRAM_ID, date(2026, 1, 1)),
        )

        # Routine header.
        _execute(
            """
            INSERT INTO routine (id_routine, status, creation_date, name,
                id_workout_program, id_trainer_creator)
            VALUES (%s, 'APPROVED', %s, %s, %s, %s)
            """,
            (ROUTINE_ID, date(2026, 1, 1), "Rutina solicitada", PROGRAM_ID, TRAINER_ID),
        )

        # Resulting routine (different from the requested one).
        _execute(
            """
            INSERT INTO routine (id_routine, status, creation_date, name,
                id_workout_program, id_trainer_creator)
            VALUES (%s, 'APPROVED', %s, %s, %s, %s)
            """,
            (RESULTING_ROUTINE_ID, date(2026, 1, 1), "Rutina resultante", PROGRAM_ID, TRAINER_ID),
        )

        _execute("INSERT INTO parameters_routine (id_routine,total_exercises,intensity_level,cardio_ratio,strength_ratio) VALUES (%s,1,'HIGH',0,100)", (ROUTINE_ID,))
        _execute("""INSERT INTO routine_structure (id_routine,structure_json) VALUES (%s,'{"blocks":[]}')""", (ROUTINE_ID,))
        # Assignment: routine assigned to client.
        _execute(
            """
            INSERT INTO assignment (id_routine, id_client, fecha_asignacion)
            VALUES (%s, %s, %s)
            """,
            (ROUTINE_ID, CLIENT_ID, date(2026, 2, 1)),
        )

    # ------------------------------------------------------------------
    # Dependency overrides
    # ------------------------------------------------------------------

    def _install_overrides(self, actor: ActorDTO) -> None:
        """Wire TestClient to the test pool and the given actor."""

        async def _tm_override():
            tm = _TestPoolTransactionManager(self._test_pool)
            async with tm:
                yield tm

        app.dependency_overrides[get_transaction_manager] = _tm_override
        app.dependency_overrides[get_current_actor] = lambda: actor

    # ------------------------------------------------------------------
    # Helpers
    # ------------------------------------------------------------------

    def _post_request(self, payload: dict) -> TestClient.response:
        return self.client.post("/api/v1/adjustments/request", json=payload)

    def _post_resolve(self, id_request: int, payload: dict) -> TestClient.response:
        return self.client.post(
            f"/api/v1/adjustments/{id_request}/resolve", json=payload
        )

    def _valid_request_payload(self) -> dict:
        return {
            "id_routine": ROUTINE_ID,
            "id_trainer": TRAINER_ID,
            "reason": "Me duele la rodilla, necesito menos impacto.",
            "request_date": REQUEST_DATE.isoformat(),
        }

    def _valid_resolve_payload(self) -> dict:
        return {
            "adjustment_description": "Se reemplazan saltos por pasos laterales.",
            "id_routine_resulting": RESULTING_ROUTINE_ID,
            "response_date": RESPONSE_DATE.isoformat(),
        }

    # ------------------------------------------------------------------
    # Create request: happy path
    # ------------------------------------------------------------------

    def test_resolved_request_without_successor_remains_readable(self):
        created = self._post_request(self._valid_request_payload())
        self.assertEqual(created.status_code, 201, created.text)
        self._install_overrides(ActorDTO(id_user=TRAINER_ID, role=UserRole.TRAINER))
        payload = self._valid_resolve_payload()
        del payload["id_routine_resulting"]
        result = self._post_resolve(created.json()["id_request"], payload)
        self.assertEqual(result.status_code, 201, result.text)
        listing = self.client.get(f"/api/v1/adjustment-requests/trainer/{TRAINER_ID}")
        self.assertEqual(listing.status_code, 200, listing.text)
        self.assertEqual(len(listing.json()), 1)

    def test_create_adjustment_request_happy_path(self) -> None:
        response = self._post_request(self._valid_request_payload())
        self.assertEqual(response.status_code, 201, response.text)
        body = response.json()

        self.assertEqual(body["id_routine"], ROUTINE_ID)
        self.assertEqual(body["id_client"], CLIENT_ID)
        self.assertEqual(body["id_trainer"], TRAINER_ID)
        self.assertEqual(body["reason"], "Me duele la rodilla, necesito menos impacto.")
        self.assertEqual(body["request_date"], REQUEST_DATE.isoformat())
        self.assertEqual(body["status"], "PENDING")
        self.assertIsInstance(body["id_request"], int)

        id_request = body["id_request"]

        # Persisted row matches.
        row = _fetch_one(
            """
            SELECT id_client, id_routine, id_trainer, motivo, estado
            FROM request WHERE id_request = %s
            """,
            (id_request,),
        )
        self.assertEqual(row[0], CLIENT_ID)
        self.assertEqual(row[1], ROUTINE_ID)
        self.assertEqual(row[2], TRAINER_ID)
        self.assertEqual(row[3], "Me duele la rodilla, necesito menos impacto.")
        self.assertEqual(row[4], "PENDING")

    # ------------------------------------------------------------------
    # Create request: error cases
    # ------------------------------------------------------------------

    def test_create_request_non_client_actor_receives_409(self) -> None:
        self._install_overrides(ActorDTO(id_user=TRAINER_ID, role=UserRole.TRAINER))
        try:
            response = self._post_request(self._valid_request_payload())
            self.assertEqual(response.status_code, 409, response.text)
            body = response.json()
            self.assertEqual(body["code"], "BUSINESS_RULE_VIOLATION")
        finally:
            self._install_overrides(ActorDTO(id_user=CLIENT_ID, role=UserRole.CLIENT))

    def test_create_request_unassigned_routine_receives_422(self) -> None:
        # Routine 999999 is not assigned to this client.
        payload = self._valid_request_payload()
        payload["id_routine"] = 999999
        response = self._post_request(payload)
        self.assertEqual(response.status_code, 422, response.text)
        body = response.json()
        self.assertEqual(body["code"], "ROUTINE_NOT_ASSIGNED")

    def test_create_request_duplicate_pending_receives_409(self) -> None:
        # First request succeeds.
        first = self._post_request(self._valid_request_payload())
        self.assertEqual(first.status_code, 201, first.text)

        # Second request for the same client/routine must conflict.
        response = self._post_request(self._valid_request_payload())
        self.assertEqual(response.status_code, 409, response.text)
        body = response.json()
        self.assertEqual(body["code"], "PENDING_REQUEST_EXISTS")

    def test_database_rejects_a_second_pending_request(self) -> None:
        response = self._post_request(self._valid_request_payload())
        self.assertEqual(response.status_code, 201, response.text)

        with self.assertRaises(psycopg.errors.UniqueViolation):
            _execute(
                """
                INSERT INTO request (
                    id_client, id_routine, id_trainer,
                    fecha_solicitud, motivo, estado
                ) VALUES (%s, %s, %s, %s, %s, %s)
                """,
                (
                    CLIENT_ID,
                    ROUTINE_ID,
                    TRAINER_ID,
                    REQUEST_DATE,
                    "Second pending request",
                    "PENDING",
                ),
            )

    def test_create_request_invalid_payload_receives_422(self) -> None:
        payload = self._valid_request_payload()
        payload["reason"] = ""
        response = self._post_request(payload)
        self.assertEqual(response.status_code, 422, response.text)

    # ------------------------------------------------------------------
    # Resolve request: happy path
    # ------------------------------------------------------------------

    def test_resolve_adjustment_request_happy_path(self) -> None:
        create_response = self._post_request(self._valid_request_payload())
        self.assertEqual(create_response.status_code, 201, create_response.text)
        id_request = create_response.json()["id_request"]

        # Switch actor to the trainer who resolves.
        self._install_overrides(ActorDTO(id_user=TRAINER_ID, role=UserRole.TRAINER))
        try:
            response = self._post_resolve(id_request, self._valid_resolve_payload())
            self.assertEqual(response.status_code, 201, response.text)
            body = response.json()

            self.assertEqual(body["id_request"], id_request)
            self.assertEqual(body["id_trainer_resolver"], TRAINER_ID)
            self.assertEqual(
                body["adjustment_description"],
                "Se reemplazan saltos por pasos laterales.",
            )
            self.assertEqual(body["response_date"], RESPONSE_DATE.isoformat())
            self.assertEqual(body["id_routine_resulting"], RESULTING_ROUTINE_ID)

            # The request is now RESOLVED.
            row = _fetch_one(
                "SELECT estado FROM request WHERE id_request = %s",
                (id_request,),
            )
            self.assertEqual(row[0], "RESOLVED")

            # The result row exists.
            result_row = _fetch_one(
                """
                SELECT descripcion_ajuste, id_trainer_resolutor, id_routine_resultante
                FROM adjustment_result WHERE id_request = %s
                """,
                (id_request,),
            )
            self.assertEqual(
                result_row[0], "Se reemplazan saltos por pasos laterales."
            )
            self.assertEqual(result_row[1], TRAINER_ID)
            self.assertEqual(result_row[2], RESULTING_ROUTINE_ID)
        finally:
            self._install_overrides(ActorDTO(id_user=CLIENT_ID, role=UserRole.CLIENT))

    # ------------------------------------------------------------------
    # Resolve request: error cases
    # ------------------------------------------------------------------

    def test_resolve_non_trainer_actor_receives_409(self) -> None:
        create_response = self._post_request(self._valid_request_payload())
        self.assertEqual(create_response.status_code, 201, create_response.text)
        id_request = create_response.json()["id_request"]

        # Client tries to resolve -> 409 business rule violation.
        response = self._post_resolve(id_request, self._valid_resolve_payload())
        self.assertEqual(response.status_code, 409, response.text)
        body = response.json()
        self.assertEqual(body["code"], "BUSINESS_RULE_VIOLATION")

    def test_resolve_nonexistent_request_receives_404(self) -> None:
        self._install_overrides(ActorDTO(id_user=TRAINER_ID, role=UserRole.TRAINER))
        try:
            response = self._post_resolve(999999, self._valid_resolve_payload())
            self.assertEqual(response.status_code, 404, response.text)
            body = response.json()
            self.assertEqual(body["code"], "RESOURCE_NOT_FOUND")
        finally:
            self._install_overrides(ActorDTO(id_user=CLIENT_ID, role=UserRole.CLIENT))

    def test_resolve_trainer_mismatch_receives_409(self) -> None:
        create_response = self._post_request(self._valid_request_payload())
        self.assertEqual(create_response.status_code, 201, create_response.text)
        id_request = create_response.json()["id_request"]

        # A different trainer tries to resolve -> trainer mismatch.
        self._install_overrides(
            ActorDTO(id_user=OTHER_TRAINER_ID, role=UserRole.TRAINER)
        )
        try:
            response = self._post_resolve(id_request, self._valid_resolve_payload())
            self.assertEqual(response.status_code, 409, response.text)
            body = response.json()
            self.assertEqual(body["code"], "BUSINESS_RULE_VIOLATION")
        finally:
            self._install_overrides(ActorDTO(id_user=CLIENT_ID, role=UserRole.CLIENT))

    def test_database_trigger_rejects_result_from_unselected_trainer(self) -> None:
        create_response = self._post_request(self._valid_request_payload())
        self.assertEqual(create_response.status_code, 201, create_response.text)
        id_request = create_response.json()["id_request"]

        with self.assertRaises(psycopg.Error) as raised:
            _execute(
                """
                INSERT INTO adjustment_result (
                    id_request, fecha_respuesta, descripcion_ajuste,
                    id_routine_resultante, id_trainer_resolutor
                ) VALUES (%s, %s, %s, %s, %s)
                """,
                (
                    id_request,
                    RESPONSE_DATE,
                    "Unauthorized adjustment",
                    RESULTING_ROUTINE_ID,
                    OTHER_TRAINER_ID,
                ),
            )
        self.assertIn("does not match", str(raised.exception))

    def test_resolve_already_resolved_request_receives_409(self) -> None:
        create_response = self._post_request(self._valid_request_payload())
        self.assertEqual(create_response.status_code, 201, create_response.text)
        id_request = create_response.json()["id_request"]

        self._install_overrides(ActorDTO(id_user=TRAINER_ID, role=UserRole.TRAINER))
        try:
            # First resolution succeeds.
            first = self._post_resolve(id_request, self._valid_resolve_payload())
            self.assertEqual(first.status_code, 201, first.text)

            # Second resolution must fail.
            response = self._post_resolve(id_request, self._valid_resolve_payload())
            self.assertEqual(response.status_code, 409, response.text)
            body = response.json()
            self.assertEqual(body["code"], "BUSINESS_RULE_VIOLATION")
        finally:
            self._install_overrides(ActorDTO(id_user=CLIENT_ID, role=UserRole.CLIENT))

    def test_resolve_result_before_request_receives_409(self) -> None:
        create_response = self._post_request(self._valid_request_payload())
        self.assertEqual(create_response.status_code, 201, create_response.text)
        id_request = create_response.json()["id_request"]

        self._install_overrides(ActorDTO(id_user=TRAINER_ID, role=UserRole.TRAINER))
        try:
            payload = self._valid_resolve_payload()
            payload["response_date"] = date(2026, 5, 1).isoformat()  # before request
            response = self._post_resolve(id_request, payload)
            self.assertEqual(response.status_code, 409, response.text)
            body = response.json()
            self.assertEqual(body["code"], "BUSINESS_RULE_VIOLATION")
        finally:
            self._install_overrides(ActorDTO(id_user=CLIENT_ID, role=UserRole.CLIENT))


if __name__ == "__main__":
    unittest.main()
