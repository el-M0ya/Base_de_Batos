"""Pruebas de Rendimiento - RNF-03 y RNF-04 (E10-04).

Tests de rendimiento para verificar:
- RNF-03: Rutina activa inmediata (latencia < 100ms p95)
- RNF-04: Concurrencia (50 usuarios, latencia < 500ms p95)
"""

import unittest
import time
import statistics
from concurrent.futures import ThreadPoolExecutor, as_completed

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


class TestAcceptancePerformance(unittest.TestCase):
    """Pruebas de rendimiento RNF-03 y RNF-04."""

    @classmethod
    def setUpClass(cls):
        """Configurar BD de pruebas y cargar dataset oficial."""
        import asyncio
        asyncio.run(apply_schema_scripts())
        cls.dataset_result = load_official_dataset()

        cls.client = TestClient(app)

        # Login como admin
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
    # RNF-03: Rutina activa inmediata (< 100ms p95)
    # =========================================================================

    def test_perf_001_latencia_rutina_activa_p95(self):
        """TC-PERF-001: Latencia consulta rutina activa p95 < 100ms (RNF-03)."""
        # Obtener un assignment_id válido
        import psycopg
        from tests.integration.support.database import TEST_DB_HOST, TEST_DB_PORT, TEST_DB_NAME, TEST_DB_USER, TEST_DB_PASSWORD
        dsn = f"host={TEST_DB_HOST} port={TEST_DB_PORT} dbname={TEST_DB_NAME} user={TEST_DB_USER} password={TEST_DB_PASSWORD}"
        conn = psycopg.connect(dsn, autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("SELECT id_assignment FROM assignment LIMIT 1")
                row = cur.fetchone()
                if not row:
                    self.skipTest("No hay asignaciones en la BD")
                assignment_id = row[0]
        finally:
            conn.close()

        # Medir latencia en 100 peticiones
        latencies = []
        for _ in range(100):
            start = time.perf_counter()
            response = self.client.get(f"/assignments/{assignment_id}/active-routine", headers=self.headers)
            end = time.perf_counter()
            self.assertEqual(response.status_code, 200)
            latencies.append((end - start) * 1000)  # ms

        # Calcular percentil 95
        latencies.sort()
        p95_index = int(len(latencies) * 0.95)
        p95 = latencies[p95_index]
        mean = statistics.mean(latencies)

        print(f"RNF-003 - Latencia rutina activa: p95={p95:.2f}ms, mean={mean:.2f}ms, max={max(latencies):.2f}ms")

        # Umbral propuesto: p95 < 100ms
        self.assertLess(p95, 100, f"p95 latencia ({p95:.2f}ms) excede 100ms")

    def test_perf_002_latencia_consulta_ejercicios(self):
        """TC-PERF-002: Latencia consulta ejercicios con filtros."""
        latencies = []
        for _ in range(50):
            start = time.perf_counter()
            response = self.client.get("/exercises?exercise_type=fuerza&intensity=alto", headers=self.headers)
            end = time.perf_counter()
            self.assertEqual(response.status_code, 200)
            latencies.append((end - start) * 1000)

        latencies.sort()
        p95 = latencies[int(len(latencies) * 0.95)]
        print(f"Consulta ejercicios - p95={p95:.2f}ms")
        self.assertLess(p95, 200, "Consulta ejercicios p95 > 200ms")

    # =========================================================================
    # RNF-04: Concurrencia (50 usuarios, < 500ms p95)
    # =========================================================================

    def test_perf_003_concurrencia_50_usuarios(self):
        """TC-PERF-003: Concurrencia 50 usuarios p95 < 500ms (RNF-04)."""
        # Crear 50 tokens de usuarios diferentes (usar clientes del dataset)
        import psycopg
        from tests.integration.support.database import TEST_DB_HOST, TEST_DB_PORT, TEST_DB_NAME, TEST_DB_USER, TEST_DB_PASSWORD
        dsn = f"host={TEST_DB_HOST} port={TEST_DB_PORT} dbname={TEST_DB_NAME} user={TEST_DB_USER} password={TEST_DB_PASSWORD}"
        conn = psycopg.connect(dsn, autocommit=True)
        tokens = []
        try:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT u.email FROM app_user u
                    JOIN client c ON u.id_user = c.id_client
                    WHERE u.role = 'CLIENT' AND u.is_active = true
                    LIMIT 50
                """)
                emails = [row[0] for row in cur.fetchall()]

                for email in emails:
                    client = TestClient(app)
                    login_resp = client.post("/auth/login", json={"email": email, "password": "password123"})
                    if login_resp.status_code == 200:
                        tokens.append(login_resp.json()["access_token"])
        finally:
            conn.close()

        if len(tokens) < 10:
            self.skipTest(f"Solo {len(tokens)} tokens disponibles, se necesitan al menos 10")

        # Función para hacer petición concurrente
        def make_request(token):
            client = TestClient(app)
            headers = {"Authorization": f"Bearer {token}"}
            start = time.perf_counter()
            response = client.get("/assignments/my", headers=headers)
            end = time.perf_counter()
            return (end - start) * 1000, response.status_code

        # Ejecutar 50 peticiones concurrentes
        latencies = []
        with ThreadPoolExecutor(max_workers=50) as executor:
            futures = [executor.submit(make_request, token) for token in tokens[:50]]
            for future in as_completed(futures):
                latency, status = future.result()
                if status == 200:
                    latencies.append(latency)

        if latencies:
            latencies.sort()
            p95 = latencies[int(len(latencies) * 0.95)]
            mean = statistics.mean(latencies)
            print(f"RNF-004 - Concurrencia 50 usuarios: p95={p95:.2f}ms, mean={mean:.2f}ms")
            self.assertLess(p95, 500, f"p95 concurrencia ({p95:.2f}ms) excede 500ms")

    def test_perf_004_latencia_reportes(self):
        """TC-PERF-004: Latencia generación de reportes."""
        latencies = []
        for _ in range(20):
            start = time.perf_counter()
            response = self.client.get("/reports/client-progress?program_id=1", headers=self.headers)
            end = time.perf_counter()
            self.assertEqual(response.status_code, 200)
            latencies.append((end - start) * 1000)

        latencies.sort()
        p95 = latencies[int(len(latencies) * 0.95)]
        print(f"Reporte progreso - p95={p95:.2f}ms")
        self.assertLess(p95, 500, "Reporte p95 > 500ms")


if __name__ == "__main__":
    unittest.main()