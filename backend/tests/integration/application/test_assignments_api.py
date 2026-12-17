"""Integration tests for routine assignments API (issue E8-02).

Covers HTTP -> application -> PostgreSQL with real transaction management:
assignment creation, client-only access, active-routine retrieval with
parameters/composition/JSONB structure, clients without assignments, and
query performance measurement against representative data.
"""

from __future__ import annotations

import asyncio
import time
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
    build_muscle_group,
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
from app.application.ports.transaction_manager import TransactionManager
from app.application.dto.actor import ActorDTO
from app.domain.value_objects.user_role import UserRole
from app.infrastructure.persistence.transaction import PsqlTransactionManager
from app.main import app

import psycopg


ADMIN_ID = 3001
TRAINER_ID = 3002
CLIENT_ID = 3003
OTHER_CLIENT_ID = 3004
PROGRAM_ID = 701
ROUTINE_ID = 801
ACTIVE_DATE = date(2026, 7, 1)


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


class AssignmentsApiIntegrationTests(IntegrationTestCase):
    """HTTP -> application -> PostgreSQL tests for assignment endpoints."""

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

    def tearDown(self) -> None:
        app.dependency_overrides.clear()

    # ------------------------------------------------------------------
    # Seeding
    # ------------------------------------------------------------------

    def _seed_common_data(self) -> None:
        """Insert users, trainers, clients, programs, catalogs, exercises."""
        build_muscle_group(id_muscle_group=4, name="Legs")
        build_workout_program(
            id_workout_program=PROGRAM_ID,
            name="Leg Day",
            objective="Lower body",
        )
        from backend.tests.integration.support.builders import build_site
        build_site(id_site=1)
        users = {}
        for user_id, name, email, role in (
            (ADMIN_ID, "Admin User", "admin@example.com", "ADMIN"),
            (TRAINER_ID, "Trainer User", "trainer@example.com", "TRAINER"),
            (CLIENT_ID, "Client User", "client@example.com", "CLIENT"),
            (OTHER_CLIENT_ID, "Other Client", "other@example.com", "CLIENT"),
        ):
            users[user_id] = build_user(id_user=user_id, name=name, email=email, role=role)

        build_trainer(users[TRAINER_ID])
        build_client(users[CLIENT_ID])
        build_client(users[OTHER_CLIENT_ID])

        _execute(
            """
            INSERT INTO authorises (
                id_trainer, id_workout_program, can_generate, can_validate,
                start_date, end_date
            ) VALUES (%s, %s, TRUE, TRUE, %s, NULL)
            """,
            (TRAINER_ID, PROGRAM_ID, date(2026, 1, 1)),
        )
        _execute(
            """
            INSERT INTO covers (id_workout_program, id_muscle_group)
            VALUES (%s, %s)
            """,
            (PROGRAM_ID, 4),
        )
        _execute(
            """
            INSERT INTO exercise_type (name)
            VALUES ('fuerza'), ('cardio'), ('flexibilidad')
            ON CONFLICT (name) DO NOTHING
            """
        )
        _execute(
            """
            INSERT INTO exercise (
                name, description, registration_date,
                id_exercise_type, id_muscle_group, id_trainer_creator
            ) VALUES (
                'Squat', 'Lower body exercise', %s,
                (SELECT id_exercise_type FROM exercise_type WHERE name = 'fuerza'),
                4, %s
            )
            """,
            (ACTIVE_DATE, TRAINER_ID),
        )

    def _seed_assignment_and_routine(self, *, assigned=True) -> int:
        """Insert a routine with full aggregate and an active assignment.

        Returns the routine identifier.
        """
        _execute(
            """
            INSERT INTO routine (
                id_routine, status, creation_date, name,
                id_workout_program, id_trainer_creator, id_client, id_routine_origin
            ) VALUES (%s, 'PENDING_REVIEW', %s, %s, %s, %s, NULL, NULL)
            """,
            (ROUTINE_ID, ACTIVE_DATE, "Fuerza activa", PROGRAM_ID, TRAINER_ID),
        )
        _execute(
            """
            INSERT INTO parameters_routine (
                id_routine, total_exercises, intensity_level,
                cardio_ratio, strength_ratio, flexibility_ratio,
                covered_muscle_group_ids
            ) VALUES (%s, 1, 'HIGH', 0.00, 100.00, 0.00, ARRAY[4])
            """,
            (ROUTINE_ID,),
        )
        _execute(
            """
            INSERT INTO contains (
                id_routine, id_exercise, execution_order,
                sets, repetitions, rest_time_seconds
            ) VALUES (%s, 1, 1, 3, 10, 60)
            """,
            (ROUTINE_ID,),
        )
        _execute(
            """
            INSERT INTO routine_structure (id_routine, structure_json)
            VALUES (%s, '{"blocks": [{"block_type": "SET", "order": 1, "id_exercise": 1, "sets": 3, "repetitions": 10, "rest_seconds": 60}]}')
            """,
            (ROUTINE_ID,),
        )
        _execute("INSERT INTO inscribed(id_client,id_workout_program,enrollment_date) VALUES (%s,%s,%s)", (CLIENT_ID,PROGRAM_ID,ACTIVE_DATE))
        if not assigned:
            return ROUTINE_ID
        _execute(
            """
            INSERT INTO assignment (
                id_routine, id_client, fecha_asignacion, fecha_fin
            ) VALUES (%s, %s, %s, NULL)
            """,
            (ROUTINE_ID, CLIENT_ID, ACTIVE_DATE),
        )
        return ROUTINE_ID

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

    def _post_assignment(
        self, id_routine: int, id_client: int, *, token: str | None = None
    ):
        headers = {}
        if token is not None:
            headers["Authorization"] = f"Bearer {token}"
        return self.client.post(
            "/api/v1/assignments",
            json={"id_routine": id_routine, "id_client": id_client},
            headers=headers,
        )

    def _get_client_assignments(
        self, id_client: int, *, token: str | None = None
    ):
        headers = {}
        if token is not None:
            headers["Authorization"] = f"Bearer {token}"
        return self.client.get(
            f"/api/v1/assignments/client/{id_client}", headers=headers
        )

    def _get_active_routine(
        self, id_client: int, *, token: str | None = None
    ):
        headers = {}
        if token is not None:
            headers["Authorization"] = f"Bearer {token}"
        return self.client.get(
            f"/api/v1/assignments/clients/{id_client}/active-routine",
            headers=headers,
        )

    # ------------------------------------------------------------------
    # Create assignment (admin only)
    # ------------------------------------------------------------------

    def test_admin_can_create_assignment(self) -> None:
        self._install_overrides(
            ActorDTO(id_user=ADMIN_ID, role=UserRole.ADMIN)
        )
        try:
            self._seed_assignment_and_routine(assigned=False)
            response = self._post_assignment(ROUTINE_ID, CLIENT_ID)
            self.assertEqual(response.status_code, 201, response.text)
            body = response.json()
            self.assertEqual(body["id_routine"], ROUTINE_ID)
            self.assertEqual(body["id_client"], CLIENT_ID)
            self.assertIn("id_assignment", body)
            self.assertIn("assignment_date", body)
        finally:
            app.dependency_overrides.clear()

    def test_unauthorized_trainer_cannot_create_assignment(self) -> None:
        self._install_overrides(
            ActorDTO(id_user=TRAINER_ID, role=UserRole.TRAINER)
        )
        try:
            self._seed_assignment_and_routine(assigned=False)
            _execute("DELETE FROM authorises WHERE id_trainer=%s", (TRAINER_ID,))
            response = self._post_assignment(ROUTINE_ID, CLIENT_ID)
            self.assertEqual(response.status_code, 403, response.text)
            body = response.json()
            self.assertEqual(body["code"], "PERMISSION_DENIED")
        finally:
            app.dependency_overrides.clear()

    def test_create_assignment_duplicate_returns_409(self) -> None:
        self._install_overrides(
            ActorDTO(id_user=ADMIN_ID, role=UserRole.ADMIN)
        )
        try:
            self._seed_assignment_and_routine(assigned=False)
            # First assignment
            response1 = self._post_assignment(ROUTINE_ID, CLIENT_ID)
            self.assertEqual(response1.status_code, 201, response1.text)
            # Duplicate assignment
            response2 = self._post_assignment(ROUTINE_ID, CLIENT_ID)
            self.assertEqual(response2.status_code, 409, response2.text)
            body = response2.json()
            self.assertEqual(body["code"], "DUPLICATE_RESOURCE")
        finally:
            app.dependency_overrides.clear()

    def test_create_assignment_missing_routine_returns_404(self) -> None:
        self._install_overrides(
            ActorDTO(id_user=ADMIN_ID, role=UserRole.ADMIN)
        )
        try:
            response = self._post_assignment(999999, CLIENT_ID)
            self.assertEqual(response.status_code, 404, response.text)
            body = response.json()
            self.assertEqual(body["code"], "RESOURCE_NOT_FOUND")
        finally:
            app.dependency_overrides.clear()

    # ------------------------------------------------------------------
    # List client assignments
    # ------------------------------------------------------------------

    def test_client_sees_own_active_assignments(self) -> None:
        self._install_overrides(
            ActorDTO(id_user=CLIENT_ID, role=UserRole.CLIENT)
        )
        try:
            self._seed_assignment_and_routine()
            response = self._get_client_assignments(CLIENT_ID)
            self.assertEqual(response.status_code, 200, response.text)
            body = response.json()
            self.assertEqual(len(body), 1)
            self.assertEqual(body[0]["id_routine"], ROUTINE_ID)
            self.assertEqual(body[0]["id_client"], CLIENT_ID)
        finally:
            app.dependency_overrides.clear()

    def test_client_cannot_see_other_client_assignments(self) -> None:
        self._install_overrides(
            ActorDTO(id_user=CLIENT_ID, role=UserRole.CLIENT)
        )
        try:
            self._seed_assignment_and_routine()
            response = self._get_client_assignments(OTHER_CLIENT_ID)
            self.assertEqual(response.status_code, 403, response.text)
            body = response.json()
            self.assertEqual(body["code"], "PERMISSION_DENIED")
        finally:
            app.dependency_overrides.clear()

    def test_admin_sees_any_client_assignments(self) -> None:
        self._install_overrides(
            ActorDTO(id_user=ADMIN_ID, role=UserRole.ADMIN)
        )
        try:
            self._seed_assignment_and_routine()
            response = self._get_client_assignments(CLIENT_ID)
            self.assertEqual(response.status_code, 200, response.text)
            self.assertEqual(len(response.json()), 1)
        finally:
            app.dependency_overrides.clear()

    def test_client_without_assignments_returns_empty_list(self) -> None:
        self._install_overrides(
            ActorDTO(id_user=CLIENT_ID, role=UserRole.CLIENT)
        )
        try:
            response = self._get_client_assignments(CLIENT_ID)
            self.assertEqual(response.status_code, 200, response.text)
            self.assertEqual(response.json(), [])
        finally:
            app.dependency_overrides.clear()

    # ------------------------------------------------------------------
    # Active routine retrieval
    # ------------------------------------------------------------------

    def test_report_keeps_matching_ids_and_names_for_homonyms(self):
        self._install_overrides(ActorDTO(id_user=ADMIN_ID, role=UserRole.ADMIN))
        self._seed_assignment_and_routine()
        _execute("INSERT INTO muscle_group(id_muscle_group,name) VALUES (15,'Other')")
        _execute("""INSERT INTO exercise(id_exercise,name,description,registration_date,
                        id_exercise_type,id_muscle_group,id_trainer_creator)
                    SELECT 2,name,description,registration_date,id_exercise_type,15,id_trainer_creator
                    FROM exercise WHERE id_exercise=1""")
        _execute("INSERT INTO contains(id_routine,id_exercise,execution_order,sets,repetitions) VALUES (801,2,2,3,8)")
        _execute("UPDATE parameters_routine SET total_exercises=2 WHERE id_routine=801")
        response = self.client.get("/api/v1/reports/rep-04/routine-performance?id_routine=801")
        self.assertEqual(response.status_code, 200, response.text)
        report = response.json()[0]
        self.assertEqual(report["exercise_ids"], [1, 2])
        self.assertEqual(len(report["exercise_names"]), 2)
        self.assertEqual(report["exercise_names"][0], report["exercise_names"][1])

    def test_latest_active_routine_does_not_mix_exercises_or_replace_zero_rest(self):
        self._install_overrides(ActorDTO(id_user=CLIENT_ID, role=UserRole.CLIENT))
        self._seed_assignment_and_routine()
        _execute("INSERT INTO routine (id_routine, status, creation_date, name, id_workout_program, id_trainer_creator) VALUES (802,'APPROVED',current_date,'New',701,3002)")
        _execute("INSERT INTO parameters_routine (id_routine,total_exercises,intensity_level,cardio_ratio,strength_ratio) VALUES (802,1,'HIGH',0,100)")
        _execute("INSERT INTO contains (id_routine,id_exercise,execution_order,sets,repetitions,rest_time_seconds) VALUES (802,1,1,2,8,0)")
        _execute("INSERT INTO assignment (id_routine,id_client,fecha_asignacion) VALUES (802,3003,current_date)")
        response = self._get_active_routine(CLIENT_ID)
        self.assertEqual(response.status_code, 200, response.text)
        body = response.json()
        self.assertEqual(body["id_routine"], 802)
        self.assertEqual([row["rest_seconds"] for row in body["composition"]], [0])
        _execute("UPDATE assignment SET fecha_fin=current_date, closed_by_adjustment=true WHERE id_routine=802")
        self.assertEqual(self._get_active_routine(CLIENT_ID).json()["id_routine"], ROUTINE_ID)

    def test_client_gets_active_routine_with_full_structure(self) -> None:
        self._install_overrides(
            ActorDTO(id_user=CLIENT_ID, role=UserRole.CLIENT)
        )
        try:
            self._seed_assignment_and_routine()
            response = self._get_active_routine(CLIENT_ID)
            self.assertEqual(response.status_code, 200, response.text)
            body = response.json()

            self.assertEqual(body["id_routine"], ROUTINE_ID)
            self.assertEqual(body["id_workout_program"], PROGRAM_ID)
            self.assertEqual(body["id_trainer_creator"], TRAINER_ID)
            self.assertEqual(body["creation_date"], ACTIVE_DATE.isoformat())
            self.assertEqual(body["status"], "PENDING_REVIEW")

            # Parameters present
            parameters = body["parameters"]
            self.assertEqual(parameters["total_exercises"], 1)
            self.assertEqual(parameters["intensity_level"], "HIGH")
            self.assertEqual(parameters["cardio_ratio"], "0.00")
            self.assertEqual(parameters["strength_ratio"], "100.00")
            self.assertEqual(parameters["flexibility_ratio"], "0.00")
            self.assertEqual(parameters["covered_muscle_group_ids"], [4])

            # Composition present
            self.assertEqual(len(body["composition"]), 1)
            self.assertEqual(body["composition"][0]["id_exercise"], 1)
            self.assertEqual(body["composition"][0]["sets"], 3)
            self.assertEqual(body["composition"][0]["repetitions"], 10)

            # JSONB structure present and complete
            self.assertIn("structure", body)
            self.assertIn("blocks", body["structure"])
            self.assertEqual(len(body["structure"]["blocks"]), 1)
            self.assertEqual(
                body["structure"]["blocks"][0]["block_type"], "SET"
            )
        finally:
            app.dependency_overrides.clear()

    def test_admin_gets_any_client_active_routine(self) -> None:
        self._install_overrides(
            ActorDTO(id_user=ADMIN_ID, role=UserRole.ADMIN)
        )
        try:
            self._seed_assignment_and_routine()
            response = self._get_active_routine(CLIENT_ID)
            self.assertEqual(response.status_code, 200, response.text)
            self.assertEqual(response.json()["id_routine"], ROUTINE_ID)
        finally:
            app.dependency_overrides.clear()

    def test_client_cannot_get_other_client_active_routine(self) -> None:
        self._install_overrides(
            ActorDTO(id_user=CLIENT_ID, role=UserRole.CLIENT)
        )
        try:
            self._seed_assignment_and_routine()
            response = self._get_active_routine(OTHER_CLIENT_ID)
            self.assertEqual(response.status_code, 403, response.text)
            body = response.json()
            self.assertEqual(body["code"], "PERMISSION_DENIED")
        finally:
            app.dependency_overrides.clear()

    def test_client_without_assignment_gets_404(self) -> None:
        self._install_overrides(
            ActorDTO(id_user=CLIENT_ID, role=UserRole.CLIENT)
        )
        try:
            response = self._get_active_routine(CLIENT_ID)
            self.assertEqual(response.status_code, 404, response.text)
            body = response.json()
            self.assertEqual(body["code"], "RESOURCE_NOT_FOUND")
        finally:
            app.dependency_overrides.clear()

    # ------------------------------------------------------------------
    # Query performance
    # ------------------------------------------------------------------

    def test_active_routine_query_performance(self) -> None:
        """Measure query time against representative data (RNF-03)."""
        self._install_overrides(
            ActorDTO(id_user=ADMIN_ID, role=UserRole.ADMIN)
        )
        try:
            self._seed_assignment_and_routine()

            # Warm-up
            self._get_active_routine(CLIENT_ID)

            # Measure 20 consecutive queries
            times = []
            for _ in range(20):
                start = time.perf_counter()
                response = self._get_active_routine(CLIENT_ID)
                elapsed = time.perf_counter() - start
                times.append(elapsed)
                self.assertEqual(response.status_code, 200, response.text)

            avg_time = sum(times) / len(times)
            max_time = max(times)

            # RNF-03: near-immediate availability. Direct SQL with indexes
            # should be well under 100ms per query on this dataset.
            self.assertLess(avg_time, 0.1, f"average query time {avg_time:.3f}s too high")
            self.assertLess(max_time, 0.2, f"max query time {max_time:.3f}s too high")
        finally:
            app.dependency_overrides.clear()


if __name__ == "__main__":
    unittest.main()
