"""Pruebas de Aceptación - Perfil Cliente (E10-04).

Tests de aceptación para el perfil Cliente cubriendo RF-29 a RF-34
y reglas de negocio R7, R12.
"""

import unittest
from datetime import date, time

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


class TestAcceptanceClient(unittest.TestCase):
    """Pruebas de aceptación para el perfil Cliente."""

    @classmethod
    def setUpClass(cls):
        """Configurar BD de pruebas y cargar dataset oficial."""
        import asyncio
        asyncio.run(apply_schema_scripts())
        cls.dataset_result = load_official_dataset()

        cls.client = TestClient(app)

        # Login como cliente (Cliente ID 100)
        login_data = {"email": "cliente100@ejemplo.com", "password": "password123"}
        response = cls.client.post("/auth/login", json=login_data)
        assert response.status_code == 200, f"Login falló: {response.text}"
        cls.client_token = response.json()["access_token"]
        cls.client_headers = {"Authorization": f"Bearer {cls.client_token}"}

    @classmethod
    def tearDownClass(cls):
        clean_all_tables()

    def setUp(self):
        self.client = TestClient(app)
        self.headers = self.client_headers

    # =========================================================================
    # RF-29: Consultar rutinas asignadas
    # =========================================================================

    def test_cli_001_ver_rutinas_asignadas(self):
        """TC-CLI-001: Ver rutinas asignadas al cliente (RF-29)."""
        response = self.client.get("/assignments/my", headers=self.headers)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertIn("items", data)
        # Verificar que todas pertenecen al cliente
        for assignment in data["items"]:
            self.assertEqual(assignment["id_client"], 100)

    def test_cli_002_ver_detalle_rutina_asignada(self):
        """TC-CLI-002: Ver detalle de rutina asignada."""
        response = self.client.get("/assignments/my", headers=self.headers)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        if data["items"]:
            assignment_id = data["items"][0]["id_assignment"]
            response = self.client.get(f"/assignments/{assignment_id}", headers=self.headers)
            self.assertEqual(response.status_code, 200)
            data = response.json()
            self.assertIn("routine", data)
            self.assertIn("id_routine", data["routine"])

    # =========================================================================
    # RF-30: Registrar sesión de entrenamiento
    # =========================================================================

    def test_cli_003_registrar_sesion_valida(self):
        """TC-CLI-003: Registrar sesión de entrenamiento válida (RF-30, R7)."""
        # Obtener una asignación del cliente
        response = self.client.get("/assignments/my", headers=self.headers)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        if data["items"]:
            assignment_id = data["items"][0]["id_assignment"]
            response = self.client.post("/training-sessions", headers=self.headers, json={
                "id_assignment": assignment_id,
                "session_date": "2026-06-15",
                "start_time": "07:00:00",
                "end_time": "08:30:00",
                "completed": True,
                "intensity_perceived": 7
            })
            self.assertEqual(response.status_code, 201)
            data = response.json()
            self.assertEqual(data["id_assignment"], assignment_id)
            self.assertTrue(data["completed"])
            self.assertEqual(data["intensity_perceived"], 7)

    def test_cli_004_registrar_sesion_sin_asignacion_falla(self):
        """TC-CLI-004: Registrar sesión sin asignación falla (R7)."""
        response = self.client.post("/training-sessions", headers=self.headers, json={
            "id_assignment": 99999,  # ID inexistente
            "session_date": "2026-06-15",
            "start_time": "07:00:00",
            "end_time": "08:30:00",
            "completed": True,
            "intensity_perceived": 7
        })
        self.assertEqual(response.status_code, 404)

    def test_cli_005_registrar_sesion_fecha_anterior_asignacion_falla(self):
        """TC-CLI-005: Sesión antes de fecha asignación falla (trigger)."""
        # Buscar asignación del cliente y su fecha
        import psycopg
        from tests.integration.support.database import TEST_DB_HOST, TEST_DB_PORT, TEST_DB_NAME, TEST_DB_USER, TEST_DB_PASSWORD
        dsn = f"host={TEST_DB_HOST} port={TEST_DB_PORT} dbname={TEST_DB_NAME} user={TEST_DB_USER} password={TEST_DB_PASSWORD}"
        conn = psycopg.connect(dsn, autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT a.id_assignment, a.fecha_asignacion
                    FROM assignment a
                    WHERE a.id_client = 100
                    LIMIT 1
                """)
                row = cur.fetchone()
                if row:
                    assignment_id, assignment_date = row
                    # Intentar crear sesión ANTES de la fecha de asignación
                    response = self.client.post("/training-sessions", headers=self.headers, json={
                        "id_assignment": assignment_id,
                        "session_date": str(assignment_date - 1),  # Día antes
                        "start_time": "07:00:00",
                        "end_time": "08:00:00",
                        "completed": True,
                        "intensity_perceived": 5
                    })
                    self.assertEqual(response.status_code, 400)
        finally:
            conn.close()

    def test_cli_006_registrar_sesion_fin_antes_inicio_falla(self):
        """TC-CLI-006: Sesión con fin antes de inicio falla."""
        import psycopg
        from tests.integration.support.database import TEST_DB_HOST, TEST_DB_PORT, TEST_DB_NAME, TEST_DB_USER, TEST_DB_PASSWORD
        dsn = f"host={TEST_DB_HOST} port={TEST_DB_PORT} dbname={TEST_DB_NAME} user={TEST_DB_USER} password={TEST_DB_PASSWORD}"
        conn = psycopg.connect(dsn, autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT a.id_assignment FROM assignment a WHERE a.id_client = 100 LIMIT 1
                """)
                row = cur.fetchone()
                if row:
                    assignment_id = row[0]
                    response = self.client.post("/training-sessions", headers=self.headers, json={
                        "id_assignment": assignment_id,
                        "session_date": "2026-06-20",
                        "start_time": "09:00:00",
                        "end_time": "08:00:00",  # Fin antes de inicio
                        "completed": True,
                        "intensity_perceived": 5
                    })
                    self.assertEqual(response.status_code, 400)
        finally:
            conn.close()

    def test_cli_007_registrar_sesion_no_completada(self):
        """TC-CLI-007: Registrar sesión no completada."""
        import psycopg
        from tests.integration.support.database import TEST_DB_HOST, TEST_DB_PORT, TEST_DB_NAME, TEST_DB_USER, TEST_DB_PASSWORD
        dsn = f"host={TEST_DB_HOST} port={TEST_DB_PORT} dbname={TEST_DB_NAME} user={TEST_DB_USER} password={TEST_DB_PASSWORD}"
        conn = psycopg.connect(dsn, autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT a.id_assignment FROM assignment a WHERE a.id_client = 100 LIMIT 1
                """)
                row = cur.fetchone()
                if row:
                    assignment_id = row[0]
                    response = self.client.post("/training-sessions", headers=self.headers, json={
                        "id_assignment": assignment_id,
                        "session_date": "2026-06-25",
                        "start_time": "07:00:00",
                        "end_time": "08:00:00",
                        "completed": False,
                        "intensity_perceived": None
                    })
                    self.assertEqual(response.status_code, 201)
                    data = response.json()
                    self.assertFalse(data["completed"])
                    self.assertIsNone(data["intensity_perceived"])
        finally:
            conn.close()

    # =========================================================================
    # RF-31: Consultar progreso personal
    # =========================================================================

    def test_cli_008_ver_progreso_personal(self):
        """TC-CLI-008: Ver progreso personal (RF-31)."""
        response = self.client.get("/reports/client-progress", headers=self.headers)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertIn("items", data)

    def test_cli_009_ver_progreso_solo_sus_datos(self):
        """TC-CLI-009: Ver solo sus propios datos (no de otros clientes)."""
        response = self.client.get("/reports/client-progress", headers=self.headers)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        # Verificar que todos los datos pertenecen al cliente 100
        for item in data.get("items", []):
            if "id_client" in item:
                self.assertEqual(item["id_client"], 100)

    # =========================================================================
    # RF-32, RF-33: Solicitar ajuste
    # =========================================================================

    def test_cli_010_solicitar_ajuste_valido(self):
        """TC-CLI-010: Solicitar ajuste válido (RF-32, RF-33)."""
        # Buscar una asignación del cliente
        import psycopg
        from tests.integration.support.database import TEST_DB_HOST, TEST_DB_PORT, TEST_DB_NAME, TEST_DB_USER, TEST_DB_PASSWORD
        dsn = f"host={TEST_DB_HOST} port={TEST_DB_PORT} dbname={TEST_DB_NAME} user={TEST_DB_USER} password={TEST_DB_PASSWORD}"
        conn = psycopg.connect(dsn, autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT a.id_assignment, a.id_routine
                    FROM assignment a
                    WHERE a.id_client = 100
                    LIMIT 1
                """)
                row = cur.fetchone()
                if row:
                    assignment_id, routine_id = row
                    response = self.client.post("/adjustment-requests", headers=self.headers, json={
                        "id_routine": routine_id,
                        "id_trainer": 2,  # Carlos Ruiz
                        "reason": "Molestia en hombro al hacer press de banca"
                    })
                    self.assertEqual(response.status_code, 201)
                    data = response.json()
                    self.assertEqual(data["id_client"], 100)
                    self.assertEqual(data["id_trainer"], 2)
                    self.assertIn("Molestia", data["reason"])
        finally:
            conn.close()

    def test_cli_011_solicitud_ajuste_sin_asignacion_falla(self):
        """TC-CLI-011: Solicitud de ajuste sin asignación falla."""
        response = self.client.post("/adjustment-requests", headers=self.headers, json={
            "id_routine": 99999,  # Rutina no asignada
            "id_trainer": 2,
            "reason": "Test"
        })
        self.assertEqual(response.status_code, 400)

    def test_cli_012_solicitud_ajuste_con_pendiente_falla(self):
        """TC-CLI-012: Solicitud ajuste con pendiente falla (R12)."""
        import psycopg
        from tests.integration.support.database import TEST_DB_HOST, TEST_DB_PORT, TEST_DB_NAME, TEST_DB_USER, TEST_DB_PASSWORD
        dsn = f"host={TEST_DB_HOST} port={TEST_DB_PORT} dbname={TEST_DB_NAME} user={TEST_DB_USER} password={TEST_DB_PASSWORD}"
        conn = psycopg.connect(dsn, autocommit=True)
        try:
            with conn.cursor() as cur:
                # Buscar una rutina que ya tenga solicitud PENDING
                cur.execute("""
                    SELECT r.id_routine
                    FROM request rq
                    JOIN routine r ON rq.id_routine = r.id_routine
                    WHERE rq.id_client = 100 AND rq.status = 'PENDING'
                    LIMIT 1
                """)
                row = cur.fetchone()
                if row:
                    routine_id = row[0]
                    # Intentar crear segunda solicitud
                    response = self.client.post("/adjustment-requests", headers=self.headers, json={
                        "id_routine": routine_id,
                        "id_trainer": 2,
                        "reason": "Segunda solicitud"
                    })
                    self.assertEqual(response.status_code, 409)  # R12
        finally:
            conn.close()

    # =========================================================================
    # RF-34: Historial de ajustes
    # =========================================================================

    def test_cli_013_ver_historial_ajustes(self):
        """TC-CLI-013: Ver historial de ajustes (RF-34)."""
        response = self.client.get("/adjustment-requests/my", headers=self.headers)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertIn("items", data)

    def test_cli_014_ver_resultado_ajuste_resuelto(self):
        """TC-CLI-014: Ver resultado de ajuste resuelto."""
        import psycopg
        from tests.integration.support.database import TEST_DB_HOST, TEST_DB_PORT, TEST_DB_NAME, TEST_DB_USER, TEST_DB_PASSWORD
        dsn = f"host={TEST_DB_HOST} port={TEST_DB_PORT} dbname={TEST_DB_NAME} user={TEST_DB_USER} password={TEST_DB_PASSWORD}"
        conn = psycopg.connect(dsn, autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT rq.id_request
                    FROM request rq
                    JOIN adjustment_result ar ON rq.id_request = ar.id_request
                    WHERE rq.id_client = 100 AND rq.status = 'RESOLVED'
                    LIMIT 1
                """)
                row = cur.fetchone()
                if row:
                    request_id = row[0]
                    response = self.client.get(f"/adjustment-requests/{request_id}", headers=self.headers)
                    self.assertEqual(response.status_code, 200)
                    data = response.json()
                    self.assertIn("adjustment_result", data)
                    self.assertEqual(data["status"], "RESOLVED")
        finally:
            conn.close()


if __name__ == "__main__":
    unittest.main()