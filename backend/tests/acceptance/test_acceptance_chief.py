"""Pruebas de Aceptación - Perfil Jefe de Sala (E10-04).

Tests de aceptación para el perfil Jefe de Sala (entrenador con can_validate)
cubriendo RF-25, RF-26, RF-27, RF-31 y reglas R10, R11.
"""

import unittest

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


class TestAcceptanceChief(unittest.TestCase):
    """Pruebas de aceptación para el perfil Jefe de Sala."""

    @classmethod
    def setUpClass(cls):
        """Configurar BD de pruebas y cargar dataset oficial."""
        import asyncio
        asyncio.run(apply_schema_scripts())
        cls.dataset_result = load_official_dataset()

        cls.client = TestClient(app)

        # Login como jefe de sala (David Martín - ID 6, tiene can_validate en todos los programas)
        login_data = {"email": "david.martin@ejemplo.com", "password": "password123"}
        response = cls.client.post("/auth/login", json=login_data)
        assert response.status_code == 200, f"Login falló: {response.text}"
        cls.chief_token = response.json()["access_token"]
        cls.chief_headers = {"Authorization": f"Bearer {cls.chief_token}"}

    @classmethod
    def tearDownClass(cls):
        clean_all_tables()

    def setUp(self):
        self.client = TestClient(app)
        self.headers = self.chief_headers

    # =========================================================================
    # RF-25: Revisar rutina
    # =========================================================================

    def test_chf_001_ver_rutinas_pendientes(self):
        """TC-CHF-001: Ver rutinas pendientes de revisión."""
        response = self.client.get("/routine-reviews/pending", headers=self.headers)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertIn("items", data)
        # Verificar que todas están en PENDING_REVIEW
        for routine in data["items"]:
            self.assertEqual(routine["status"], "PENDING_REVIEW")

    def test_chf_002_revisar_rutina_con_observaciones(self):
        """TC-CHF-002: Revisar rutina registrando observaciones (RF-25)."""
        # Buscar una rutina pendiente
        import psycopg
        from tests.integration.support.database import TEST_DB_HOST, TEST_DB_PORT, TEST_DB_NAME, TEST_DB_USER, TEST_DB_PASSWORD
        dsn = f"host={TEST_DB_HOST} port={TEST_DB_PORT} dbname={TEST_DB_NAME} user={TEST_DB_USER} password={TEST_DB_PASSWORD}"
        conn = psycopg.connect(dsn, autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT id_routine FROM routine WHERE status = 'PENDING_REVIEW' LIMIT 1
                """)
                row = cur.fetchone()
                if row:
                    routine_id = row[0]
                    response = self.client.post(
                        f"/routine-reviews/{routine_id}/review",
                        headers=self.headers,
                        json={
                            "decision": "APPROVED",
                            "observations": "Rutina bien estructurada, cumple parámetros"
                        }
                    )
                    self.assertEqual(response.status_code, 200)
                    data = response.json()
                    self.assertEqual(data["decision"], "APPROVED")
                    self.assertIn("observations", data)
        finally:
            conn.close()

    # =========================================================================
    # RF-26: Aprobar o rechazar rutina
    # =========================================================================

    def test_chf_003_aprobar_rutina(self):
        """TC-CHF-003: Aprobar rutina (RF-26)."""
        import psycopg
        from tests.integration.support.database import TEST_DB_HOST, TEST_DB_PORT, TEST_DB_NAME, TEST_DB_USER, TEST_DB_PASSWORD
        dsn = f"host={TEST_DB_HOST} port={TEST_DB_PORT} dbname={TEST_DB_NAME} user={TEST_DB_USER} password={TEST_DB_PASSWORD}"
        conn = psycopg.connect(dsn, autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT id_routine FROM routine WHERE status = 'PENDING_REVIEW' LIMIT 1
                """)
                row = cur.fetchone()
                if row:
                    routine_id = row[0]
                    response = self.client.post(
                        f"/routine-reviews/{routine_id}/review",
                        headers=self.headers,
                        json={
                            "decision": "APPROVED",
                            "observations": "Rutina aprobada, cumple todos los parámetros"
                        }
                    )
                    self.assertEqual(response.status_code, 200)
                    data = response.json()
                    self.assertEqual(data["decision"], "APPROVED")
                    # Verificar que la rutina cambió a APPROVED
                    import psycopg
                    conn2 = psycopg.connect(dsn, autocommit=True)
                    try:
                        with conn2.cursor() as cur2:
                            cur2.execute("SELECT status FROM routine WHERE id_routine = %s", (routine_id,))
                            status = cur2.fetchone()[0]
                            self.assertEqual(status, "APPROVED")
                    finally:
                        conn2.close()
        finally:
            conn.close()

    def test_chf_004_rechazar_rutina_con_observaciones(self):
        """TC-CHF-004: Rechazar rutina con observaciones obligatorias (R10)."""
        import psycopg
        from tests.integration.support.database import TEST_DB_HOST, TEST_DB_PORT, TEST_DB_NAME, TEST_DB_USER, TEST_DB_PASSWORD
        dsn = f"host={TEST_DB_HOST} port={TEST_DB_PORT} dbname={TEST_DB_NAME} user={TEST_DB_USER} password={TEST_DB_PASSWORD}"
        conn = psycopg.connect(dsn, autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT id_routine FROM routine WHERE status = 'PENDING_REVIEW' LIMIT 1
                """)
                row = cur.fetchone()
                if row:
                    routine_id = row[0]
                    # Rechazar CON observaciones (debe pasar)
                    response = self.client.post(
                        f"/routine-reviews/{routine_id}/review",
                        headers=self.headers,
                        json={
                            "decision": "REJECTED",
                            "observations": "No cumple proporciones de cardio requeridas"
                        }
                    )
                    self.assertEqual(response.status_code, 200)
                    data = response.json()
                    self.assertEqual(data["decision"], "REJECTED")
                    self.assertIn("observations", data)
        finally:
            conn.close()

    def test_chf_005_rechazar_sin_observaciones_falla(self):
        """TC-CHF-005: Rechazar sin observaciones falla (R10)."""
        import psycopg
        from tests.integration.support.database import TEST_DB_HOST, TEST_DB_PORT, TEST_DB_NAME, TEST_DB_USER, TEST_DB_PASSWORD
        dsn = f"host={TEST_DB_HOST} port={TEST_DB_PORT} dbname={TEST_DB_NAME} user={TEST_DB_USER} password={TEST_DB_PASSWORD}"
        conn = psycopg.connect(dsn, autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT id_routine FROM routine WHERE status = 'PENDING_REVIEW' LIMIT 1
                """)
                row = cur.fetchone()
                if row:
                    routine_id = row[0]
                    # Rechazar SIN observaciones (debe fallar)
                    response = self.client.post(
                        f"/routine-reviews/{routine_id}/review",
                        headers=self.headers,
                        json={
                            "decision": "REJECTED",
                            "observations": ""  # Vacío
                        }
                    )
                    self.assertEqual(response.status_code, 422)
        finally:
            conn.close()

    def test_chf_006_solicitar_otra_rutina(self):
        """TC-CHF-006: Solicitar generación de otra rutina (R11)."""
        import psycopg
        from tests.integration.support.database import TEST_DB_HOST, TEST_DB_PORT, TEST_DB_NAME, TEST_DB_USER, TEST_DB_PASSWORD
        dsn = f"host={TEST_DB_HOST} port={TEST_DB_PORT} dbname={TEST_DB_NAME} user={TEST_DB_USER} password={TEST_DB_PASSWORD}"
        conn = psycopg.connect(dsn, autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT id_routine FROM routine WHERE status = 'PENDING_REVIEW' LIMIT 1
                """)
                row = cur.fetchone()
                if row:
                    routine_id = row[0]
                    # Solicitar otra rutina (decisión REPLACED)
                    response = self.client.post(
                        f"/routine-reviews/{routine_id}/review",
                        headers=self.headers,
                        json={
                            "decision": "REPLACED",
                            "observations": "Generar otra con más ejercicios de fuerza"
                        }
                    )
                    self.assertEqual(response.status_code, 200)
                    data = response.json()
                    self.assertEqual(data["decision"], "REPLACED")
                    # Verificar que la original quedó REPLACED y hay una nueva
                    import psycopg
                    conn2 = psycopg.connect(dsn, autocommit=True)
                    try:
                        with conn2.cursor() as cur2:
                            cur2.execute("SELECT status FROM routine WHERE id_routine = %s", (routine_id,))
                            status = cur2.fetchone()[0]
                            self.assertEqual(status, "REPLACED")
                            # Verificar que hay una nueva rutina con id_routine_origin
                            cur2.execute("SELECT id_routine_origin FROM routine WHERE id_routine_origin = %s", (routine_id,))
                            new_routine = cur2.fetchone()
                            self.assertIsNotNone(new_routine)
                    finally:
                        conn2.close()
        finally:
            conn.close()

    # =========================================================================
    # RF-27: Linaje de rutina (R11)
    # =========================================================================

    def test_chf_007_ver_linaje_rutina_reemplazada(self):
        """TC-CHF-007: Ver linaje de rutina reemplazada (R11, RF-27)."""
        import psycopg
        from tests.integration.support.database import TEST_DB_HOST, TEST_DB_PORT, TEST_DB_NAME, TEST_DB_USER, TEST_DB_PASSWORD
        dsn = f"host={TEST_DB_HOST} port={TEST_DB_PORT} dbname={TEST_DB_NAME} user={TEST_DB_USER} password={TEST_DB_PASSWORD}"
        conn = psycopg.connect(dsn, autocommit=True)
        try:
            with conn.cursor() as cur:
                # Buscar rutinas REPLACED que tengan origen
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
                    response = self.client.get(f"/routines/{nueva_id}/lineage", headers=self.headers)
                    self.assertEqual(response.status_code, 200)
                    data = response.json()
                    self.assertEqual(data["id_routine_origin"], original_id)
        finally:
            conn.close()

    # =========================================================================
    # RF-31: Reportes de progreso
    # =========================================================================

    def test_chf_008_ver_reportes_progreso(self):
        """TC-CHF-008: Ver reportes de progreso (RF-31)."""
        response = self.client.get("/reports/client-progress?program_id=1", headers=self.headers)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertIn("items", data)


if __name__ == "__main__":
    unittest.main()