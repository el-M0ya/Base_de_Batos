"""Pruebas de Aceptación - Reglas de Negocio Transversales (E10-04).

Tests que verifican las reglas de negocio R1-R13 que aplican transversalmente
a todos los perfiles.
"""

import unittest
import psycopg

from fastapi.testclient import TestClient

from app.main import app
from tests.integration.support.database import (
    apply_schema_scripts,
    clean_all_tables,
    TEST_DB_NAME,
    TEST_DB_HOST,
    TEST_DB_PORT,
    TEST_DB_USER,
    TEST_DB_PASSWORD,
)

from backend.scripts.load_test_data import load_official_dataset


class TestAcceptanceBusinessRules(unittest.TestCase):
    """Pruebas de aceptación para reglas de negocio transversales."""

    @classmethod
    def setUpClass(cls):
        """Configurar BD de pruebas y cargar dataset oficial."""
        import asyncio
        asyncio.run(apply_schema_scripts())
        cls.dataset_result = load_official_dataset()

        cls.client = TestClient(app)

        # Login como admin para tests transversales
        login_data = {"email": "admin@ejemplo.com", "password": "password123"}
        response = cls.client.post("/auth/login", json=login_data)
        assert response.status_code == 200, f"Login falló: {response.text}"
        cls.admin_token = response.json()["access_token"]
        cls.admin_headers = {"Authorization": f"Bearer {cls.admin_token}"}

    @classmethod
    def tearDownClass(cls):
        clean_all_tables()

    def setUp(self):
        self.client = TestClient(app)
        self.headers = self.admin_headers

    # =========================================================================
    # R1: Ejercicio duplicado = mismo nombre normalizado + mismo MG (U-12)
    # =========================================================================

    def test_bus_001_ejercicio_duplicado_mismo_mg_rechazado(self):
        """TC-BUS-001: Ejercicio duplicado (mismo nombre normalizado + mismo MG) rechazado (U-12, R1)."""
        # Obtener un ejercicio existente
        import psycopg
        dsn = f"host={TEST_DB_HOST} port={TEST_DB_PORT} dbname={TEST_DB_NAME} user={TEST_DB_USER} password={TEST_DB_PASSWORD}"
        conn = psycopg.connect(dsn, autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT e.name, e.id_muscle_group, e.id_exercise_type, e.intensity
                    FROM exercise e
                    LIMIT 1
                """)
                row = cur.fetchone()
                if row:
                    name, mg_id, ex_type_id, intensity = row
                    # Intentar crear ejercicio con mismo nombre (case insensitive) y mismo MG
                    response = self.client.post("/exercises", headers=self.headers, json={
                        "name": name.upper(),  # Diferente caso
                        "description": "Duplicado test",
                        "id_exercise_type": ex_type_id,
                        "id_muscle_group": mg_id,
                        "intensity": intensity
                    })
                    self.assertEqual(response.status_code, 409, "Debe rechazar ejercicio duplicado")
        finally:
            conn.close()

    def test_bus_002_ejercicio_mismo_nombre_distinto_mg_permitido(self):
        """TC-BUS-002: Mismo nombre en distinto MG permitido (U-12 excepción)."""
        import psycopg
        dsn = f"host={TEST_DB_HOST} port={TEST_DB_PORT} dbname={TEST_DB_NAME} user={TEST_DB_USER} password={TEST_DB_PASSWORD}"
        conn = psycopg.connect(dsn, autocommit=True)
        try:
            with conn.cursor() as cur:
                # Obtener dos MG distintos
                cur.execute("SELECT id_muscle_group, name FROM muscle_group LIMIT 2")
                mgs = cur.fetchall()
                if len(mgs) >= 2:
                    mg1_id, mg1_name = mgs[0]
                    mg2_id, mg2_name = mgs[1]
                    # Crear ejercicio en MG1
                    resp1 = self.client.post("/exercises", headers=self.headers, json={
                        "name": "Ejercicio Test Mismo Nombre",
                        "description": "Test",
                        "id_exercise_type": 1,
                        "id_muscle_group": mg1_id,
                        "intensity": "alto"
                    })
                    self.assertEqual(resp1.status_code, 201)
                    # Crear ejercicio con MISMO nombre en MG2 (debe permitir)
                    resp2 = self.client.post("/exercises", headers=self.headers, json={
                        "name": "Ejercicio Test Mismo Nombre",
                        "description": "Test",
                        "id_exercise_type": 1,
                        "id_muscle_group": mg2_id,
                        "intensity": "medio"
                    })
                    self.assertEqual(resp2.status_code, 201, "Mismo nombre en distinto MG debe permitirse")
        finally:
            conn.close()

    # =========================================================================
    # R2: Solo creador reclasifica ejercicio
    # =========================================================================

    def test_bus_003_solo_creador_reclasifica(self):
        """TC-BUS-003: Solo creador puede reclasificar (R2)."""
        # Login como trainer 3 (Ana López)
        login_resp = self.client.post("/auth/login", json={
            "email": "ana.lopez@ejemplo.com",
            "password": "password123"
        })
        self.assertEqual(login_resp.status_code, 200)
        trainer3_token = login_resp.json()["access_token"]
        trainer3_headers = {"Authorization": f"Bearer {trainer3_token}"}

        # Intentar reclasificar ejercicio de trainer 2 (Carlos)
        import psycopg
        dsn = f"host={TEST_DB_HOST} port={TEST_DB_PORT} dbname={TEST_DB_NAME} user={TEST_DB_USER} password={TEST_DB_PASSWORD}"
        conn = psycopg.connect(dsn, autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("SELECT id_exercise FROM exercise WHERE id_trainer_creator = 2 LIMIT 1")
                row = cur.fetchone()
                if row:
                    exercise_id = row[0]
                    response = self.client.patch(f"/exercises/{exercise_id}", headers=trainer3_headers, json={
                        "exercise_type": "cardio",
                        "intensity": "alto",
                        "id_muscle_group": 1
                    })
                    self.assertEqual(response.status_code, 403, "Solo creador debe poder reclasificar")
        finally:
            conn.close()

    # =========================================================================
    # R3: Generar/validar solo con auth vigente
    # =========================================================================

    def test_bus_004_generar_sin_auth_vigente_falla(self):
        """TC-BUS-004: Generar rutina sin auth vigente falla (R3)."""
        # Trainer 7 (Laura) no tiene can_generate en programa 1
        login_resp = self.client.post("/auth/login", json={
            "email": "laura.jimenez@ejemplo.com",
            "password": "password123"
        })
        self.assertEqual(login_resp.status_code, 200)
        token = login_resp.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        response = self.client.post("/routines/generate", headers=headers, json={
            "id_workout_program": 1,
            "intensity_level": "MEDIUM",
            "total_exercises": 10,
            "cardio_ratio": 0.2,
            "strength_ratio": 0.6,
            "flexibility_ratio": 0.2
        })
        self.assertEqual(response.status_code, 403, "Sin can_generate debe fallar")

    def test_bus_005_validar_sin_can_validate_falla(self):
        """TC-BUS-005: Validar rutina sin can_validate falla (R3)."""
        # Trainer 4 (Miguel) no tiene can_validate
        login_resp = self.client.post("/auth/login", json={
            "email": "miguel.torres@ejemplo.com",
            "password": "password123"
        })
        self.assertEqual(login_resp.status_code, 200)
        token = login_resp.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # Buscar rutina pendiente
        import psycopg
        dsn = f"host={TEST_DB_HOST} port={TEST_DB_PORT} dbname={TEST_DB_NAME} user={TEST_DB_USER} password={TEST_DB_PASSWORD}"
        conn = psycopg.connect(dsn, autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("SELECT id_routine FROM routine WHERE status = 'PENDING_REVIEW' LIMIT 1")
                row = cur.fetchone()
                if row:
                    routine_id = row[0]
                    response = self.client.post(
                        f"/routine-reviews/{routine_id}/review",
                        headers=headers,
                        json={
                            "decision": "APPROVED",
                            "observations": "Test"
                        }
                    )
                    self.assertEqual(response.status_code, 403, "Sin can_validate debe fallar")
        finally:
            conn.close()

    # =========================================================================
    # R4: Consultar rutinas solo mismo programa
    # =========================================================================

    def test_bus_006_consultar_solo_mismo_programa(self):
        """TC-BUS-006: Trainer solo ve rutinas de su programa (R4)."""
        # Trainer 2 (Carlos) tiene auth en programas 1,2,3,4
        # Debe poder ver rutinas de programas donde tiene auth
        response = self.client.get("/routines?program_id=1", headers=self.headers)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        for routine in data["items"]:
            self.assertEqual(routine["id_workout_program"], 1)

    # =========================================================================
    # R5: No asignación duplicada (U-9)
    # =========================================================================

    def test_bus_007_asignacion_duplicada_rechazada(self):
        """TC-BUS-007: Asignación duplicada rechazada (U-9, R5)."""
        # El dataset ya tiene asignaciones, intentar duplicar
        import psycopg
        dsn = f"host={TEST_DB_HOST} port={TEST_DB_PORT} dbname={TEST_DB_NAME} user={TEST_DB_USER} password={TEST_DB_PASSWORD}"
        conn = psycopg.connect(dsn, autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT a.id_routine, a.id_client
                    FROM assignment a
                    LIMIT 1
                """)
                row = cur.fetchone()
                if row:
                    routine_id, client_id = row
                    response = self.client.post("/assignments", headers=self.headers, json={
                        "id_routine": routine_id,
                        "id_client": client_id
                    })
                    self.assertEqual(response.status_code, 409, "Asignación duplicada debe rechazarse")
        finally:
            conn.close()

    # =========================================================================
    # R6: Asignar solo a inscritos
    # =========================================================================

    def test_bus_008_asignar_no_inscrito_rechazado(self):
        """TC-BUS-008: Asignar rutina a cliente no inscrito rechazado (R6)."""
        import psycopg
        dsn = f"host={TEST_DB_HOST} port={TEST_DB_PORT} dbname={TEST_DB_NAME} user={TEST_DB_USER} password={TEST_DB_PASSWORD}"
        conn = psycopg.connect(dsn, autocommit=True)
        try:
            with conn.cursor() as cur:
                # Buscar rutina y cliente NO inscrito en ese programa
                cur.execute("""
                    SELECT r.id_routine, c.id_client, r.id_workout_program
                    FROM routine r
                    JOIN client c ON c.id_client NOT IN (
                        SELECT id_client FROM enrolled WHERE id_workout_program = r.id_workout_program
                    )
                    WHERE r.status = 'APPROVED'
                    LIMIT 1
                """)
                row = cur.fetchone()
                if row:
                    routine_id, client_id, prog_id = row
                    response = self.client.post("/assignments", headers=self.headers, json={
                        "id_routine": routine_id,
                        "id_client": client_id
                    })
                    self.assertEqual(response.status_code, 403, "Cliente no inscrito no debe poder asignarse")
        finally:
            conn.close()

    # =========================================================================
    # R7: Sesión solo en rutina asignada
    # =========================================================================

    def test_bus_009_sesion_sin_asignacion_falla(self):
        """TC-BUS-009: Sesión sin asignación falla (R7)."""
        response = self.client.post("/training-sessions", headers=self.headers, json={
            "id_assignment": 99999,
            "session_date": "2026-06-20",
            "start_time": "07:00:00",
            "end_time": "08:00:00",
            "completed": True,
            "intensity_perceived": 5
        })
        self.assertEqual(response.status_code, 404, "Asignación inexistente debe fallar")

    # =========================================================================
    # R10: Rechazo requiere observaciones
    # =========================================================================

    def test_bus_010_rechazo_sin_observaciones_falla(self):
        """TC-BUS-010: Rechazo sin observaciones falla (R10)."""
        # Login como chief (David - ID 6)
        login_resp = self.client.post("/auth/login", json={
            "email": "david.martin@ejemplo.com",
            "password": "password123"
        })
        self.assertEqual(login_resp.status_code, 200)
        chief_token = login_resp.json()["access_token"]
        chief_headers = {"Authorization": f"Bearer {chief_token}"}

        # Buscar rutina pendiente
        import psycopg
        dsn = f"host={TEST_DB_HOST} port={TEST_DB_PORT} dbname={TEST_DB_NAME} user={TEST_DB_USER} password={TEST_DB_PASSWORD}"
        conn = psycopg.connect(dsn, autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("SELECT id_routine FROM routine WHERE status = 'PENDING_REVIEW' LIMIT 1")
                row = cur.fetchone()
                if row:
                    routine_id = row[0]
                    response = self.client.post(
                        f"/routine-reviews/{routine_id}/review",
                        headers=chief_headers,
                        json={
                            "decision": "REJECTED",
                            "observations": ""
                        }
                    )
                    self.assertEqual(response.status_code, 422, "Rechazo sin observaciones debe fallar")
        finally:
            conn.close()

    def test_bus_011_rechazo_con_observaciones_pasa(self):
        """TC-BUS-011: Rechazo con observaciones pasa (R10)."""
        login_resp = self.client.post("/auth/login", json={
            "email": "david.martin@ejemplo.com",
            "password": "password123"
        })
        self.assertEqual(login_resp.status_code, 200)
        chief_token = login_resp.json()["access_token"]
        chief_headers = {"Authorization": f"Bearer {chief_token}"}

        import psycopg
        dsn = f"host={TEST_DB_HOST} port={TEST_DB_PORT} dbname={TEST_DB_NAME} user={TEST_DB_USER} password={TEST_DB_PASSWORD}"
        conn = psycopg.connect(dsn, autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("SELECT id_routine FROM routine WHERE status = 'PENDING_REVIEW' LIMIT 1")
                row = cur.fetchone()
                if row:
                    routine_id = row[0]
                    response = self.client.post(
                        f"/routine-reviews/{routine_id}/review",
                        headers=chief_headers,
                        json={
                            "decision": "REJECTED",
                            "observations": "No cumple parámetros de fuerza"
                        }
                    )
                    self.assertEqual(response.status_code, 200, "Rechazo con observaciones debe pasar")
        finally:
            conn.close()

    # =========================================================================
    # R11: Rutina reemplazo conserva linaje
    # =========================================================================

    def test_bus_012_rutina_reemplazo_conserva_linaje(self):
        """TC-BUS-012: Rutina reemplazo conserva linaje (R11)."""
        import psycopg
        dsn = f"host={TEST_DB_HOST} port={TEST_DB_PORT} dbname={TEST_DB_NAME} user={TEST_DB_USER} password={TEST_DB_PASSWORD}"
        conn = psycopg.connect(dsn, autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT r1.id_routine as original_id, r2.id_routine as nueva_id
                    FROM routine r1
                    JOIN routine r2 ON r2.id_routine_origin = r1.id_routine
                    WHERE r1.status = 'REPLACED'
                    LIMIT 1
                """)
                row = cur.fetchone()
                if row:
                    original_id, nueva_id = row
                    self.assertIsNotNone(nueva_id)
                    self.assertEqual(original_id, row[0])
                    # Verificar que la nueva tiene id_routine_origin
                    cur.execute("SELECT id_routine_origin FROM routine WHERE id_routine = %s", (nueva_id,))
                    origin = cur.fetchone()[0]
                    self.assertEqual(origin, original_id)
        finally:
            conn.close()

    # =========================================================================
    # R12: Sin ajustes concurrentes
    # =========================================================================

    def test_bus_013_ajuste_concurrente_rechazado(self):
        """TC-BUS-013: Segunda solicitud ajuste con pendiente rechazada (R12)."""
        import psycopg
        dsn = f"host={TEST_DB_HOST} port={TEST_DB_PORT} dbname={TEST_DB_NAME} user={TEST_DB_USER} password={TEST_DB_PASSWORD}"
        conn = psycopg.connect(dsn, autocommit=True)
        try:
            with conn.cursor() as cur:
                # Buscar cliente con solicitud PENDING
                cur.execute("""
                    SELECT rq.id_client, rq.id_routine, rq.id_trainer
                    FROM request rq
                    WHERE rq.status = 'PENDING'
                    LIMIT 1
                """)
                row = cur.fetchone()
                if row:
                    client_id, routine_id, trainer_id = row
                    # Login como ese cliente
                    cur.execute("SELECT email FROM app_user WHERE id_user = %s", (client_id,))
                    email_row = cur.fetchone()
                    if email_row:
                        email = email_row[0]
                        login_resp = self.client.post("/auth/login", json={
                            "email": email,
                            "password": "password123"
                        })
                        if login_resp.status_code == 200:
                            token = login_resp.json()["access_token"]
                            headers = {"Authorization": f"Bearer {token}"}
                            # Intentar segunda solicitud
                            response = self.client.post("/adjustment-requests", headers=headers, json={
                                "id_routine": routine_id,
                                "id_trainer": trainer_id,
                                "reason": "Segunda solicitud"
                            })
                            self.assertEqual(response.status_code, 409, "Segunda solicitud con pendiente debe fallar (R12)")
        finally:
            conn.close()

    # =========================================================================
    # R13: Unicidad en asociativas
    # =========================================================================

    def test_bus_014_unicidad_authorises(self):
        """TC-BUS-014: Unicidad en authorises (U-5)."""
        response = self.client.post("/authorisations", headers=self.headers, json={
            "id_trainer": 2,
            "id_workout_program": 1,
            "can_generate": True,
            "can_validate": True
        })
        # Ya existe del dataset
        self.assertEqual(response.status_code, 409)

    def test_bus_015_unicidad_enrolled(self):
        """TC-BUS-015: Unicidad en enrolled (U-4)."""
        response = self.client.post("/enrolments", headers=self.headers, json={
            "id_client": 100,
            "id_workout_program": 1
        })
        # Ya existe del dataset
        self.assertEqual(response.status_code, 409)

    def test_bus_016_unicidad_contains(self):
        """TC-BUS-016: Unicidad en contains (U-6, U-7)."""
        import psycopg
        dsn = f"host={TEST_DB_HOST} port={TEST_DB_PORT} dbname={TEST_DB_NAME} user={TEST_DB_USER} password={TEST_DB_PASSWORD}"
        conn = psycopg.connect(dsn, autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("SELECT id_routine, id_exercise FROM contains LIMIT 1")
                row = cur.fetchone()
                if row:
                    routine_id, exercise_id = row
                    response = self.client.post("/routines/contents", headers=self.headers, json={
                        "id_routine": routine_id,
                        "id_exercise": exercise_id,
                        "order": 1,
                        "sets": 3,
                        "repetitions": 10,
                        "rest_seconds": 60
                    })
                    self.assertEqual(response.status_code, 409, "Duplicado routine+exercise (U-6) o routine+order (U-7)")
        finally:
            conn.close()


if __name__ == "__main__":
    unittest.main()