"""Pruebas de Aceptación - Perfil Entrenador (E10-04).

Tests de aceptación para el perfil Entrenador cubriendo RF-11 a RF-31
y reglas de negocio R2, R3, R4.
"""

import unittest
from datetime import date
from decimal import Decimal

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


class TestAcceptanceTrainer(unittest.TestCase):
    """Pruebas de aceptación para el perfil Entrenador."""

    @classmethod
    def setUpClass(cls):
        """Configurar BD de pruebas y cargar dataset oficial."""
        import asyncio
        asyncio.run(apply_schema_scripts())
        cls.dataset_result = load_official_dataset()

        cls.client = TestClient(app)

        # Login como trainer (Carlos Ruiz - ID 2, tiene can_generate)
        login_data = {"email": "carlos.ruiz@ejemplo.com", "password": "password123"}
        response = cls.client.post("/auth/login", json=login_data)
        assert response.status_code == 200, f"Login falló: {response.text}"
        cls.trainer_token = response.json()["access_token"]
        cls.trainer_headers = {"Authorization": f"Bearer {cls.trainer_token}"}

    @classmethod
    def tearDownClass(cls):
        clean_all_tables()

    def setUp(self):
        self.client = TestClient(app)
        self.headers = self.trainer_headers

    # =========================================================================
    # RF-11: Registrar ejercicios
    # =========================================================================

    def test_trn_001_registrar_ejercicio(self):
        """TC-TRN-001: Registrar ejercicio en el banco."""
        response = self.client.post("/exercises", headers=self.headers, json={
            "name": "Nuevo Ejercicio Test",
            "description": "Descripción de prueba",
            "exercise_type": "fuerza",
            "intensity": "alto",
            "id_muscle_group": 1
        })
        self.assertEqual(response.status_code, 201)
        data = response.json()
        self.assertEqual(data["name"], "Nuevo Ejercicio Test")
        self.assertEqual(data["exercise_type"], "fuerza")
        self.assertEqual(data["intensity"], "alto")
        self.assertEqual(data["id_trainer_creator"], 2)  # Carlos Ruiz ID=2

    def test_trn_002_registrar_ejercicio_sin_auth_falla(self):
        """TC-TRN-002: Registrar ejercicio sin autenticación falla."""
        client = TestClient(app)
        response = client.post("/exercises", json={
            "name": "Ejercicio Sin Auth",
            "exercise_type": "fuerza",
            "intensity": "alto",
            "id_muscle_group": 1
        })
        self.assertEqual(response.status_code, 401)

    # =========================================================================
    # RF-12: Clasificar ejercicios
    # =========================================================================

    def test_trn_003_clasificar_ejercicio_propio(self):
        """TC-TRN-003: Clasificar ejercicio propio (RF-12)."""
        # Crear ejercicio propio
        create_resp = self.client.post("/exercises", headers=self.headers, json={
            "name": "Mi Ejercicio Propio",
            "description": "Para clasificar",
            "exercise_type": "fuerza",
            "intensity": "medio",
            "id_muscle_group": 1
        })
        self.assertEqual(create_resp.status_code, 201)
        exercise_id = create_resp.json()["id_exercise"]

        # Reclasificar (cambiar tipo, intensidad, MG)
        response = self.client.patch(f"/exercises/{exercise_id}", headers=self.headers, json={
            "exercise_type": "cardio",
            "intensity": "alto",
            "id_muscle_group": 3
        })
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["exercise_type"], "cardio")
        self.assertEqual(data["intensity"], "alto")
        self.assertEqual(data["id_muscle_group"], 3)

    def test_trn_004_clasificar_ejercicio_ajeno_falla(self):
        """TC-TRN-004: Clasificar ejercicio ajeno falla (R2)."""
        # Buscar ejercicio de otro entrenador
        import psycopg
        from tests.integration.support.database import TEST_DB_HOST, TEST_DB_PORT, TEST_DB_NAME, TEST_DB_USER, TEST_DB_PASSWORD
        dsn = f"host={TEST_DB_HOST} port={TEST_DB_PORT} dbname={TEST_DB_NAME} user={TEST_DB_USER} password={TEST_DB_PASSWORD}"
        conn = psycopg.connect(dsn, autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT id_exercise FROM exercise WHERE id_trainer_creator != 2 LIMIT 1
                """)
                row = cur.fetchone()
                if row:
                    other_exercise_id = row[0]
                    response = self.client.patch(f"/exercises/{other_exercise_id}", headers=self.headers, json={
                        "exercise_type": "cardio",
                        "intensity": "alto",
                        "id_muscle_group": 1
                    })
                    self.assertEqual(response.status_code, 403)
        finally:
            conn.close()

    # =========================================================================
    # RF-13: Consultar banco de ejercicios
    # =========================================================================

    def test_trn_005_listar_ejercicios(self):
        """TC-TRN-005: Listar ejercicios con filtros."""
        response = self.client.get("/exercises", headers=self.headers)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertIn("items", data)
        self.assertIn("total", data)
        self.assertGreaterEqual(data["total"], 150)

    def test_trn_006_filtrar_por_tipo(self):
        """TC-TRN-006: Filtrar ejercicios por tipo."""
        response = self.client.get("/exercises?exercise_type=fuerza", headers=self.headers)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        for item in data["items"]:
            self.assertEqual(item["exercise_type"], "fuerza")

    def test_trn_007_filtrar_por_intensidad(self):
        """TC-TRN-007: Filtrar ejercicios por intensidad."""
        response = self.client.get("/exercises?intensity=alto", headers=self.headers)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        for item in data["items"]:
            self.assertEqual(item["intensity"], "alto")

    def test_trn_008_filtrar_por_muscle_group(self):
        """TC-TRN-008: Filtrar ejercicios por grupo muscular."""
        response = self.client.get("/exercises?id_muscle_group=1", headers=self.headers)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        for item in data["items"]:
            self.assertEqual(item["id_muscle_group"], 1)

    def test_trn_009_ordenar_ejercicios(self):
        """TC-TRN-009: Ordenar ejercicios por cualquier columna (RF-45)."""
        # Ordenar por nombre ascendente
        response = self.client.get("/exercises?sort_by=name&sort_order=asc", headers=self.headers)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        names = [item["name"] for item in data["items"]]
        self.assertEqual(names, sorted(names))

        # Ordenar por intensidad descendente
        response = self.client.get("/exercises?sort_by=intensity&sort_order=desc", headers=self.headers)
        self.assertEqual(response.status_code, 200)

    # =========================================================================
    # RF-18, RF-20, RF-21, RF-22, RF-23, RF-24: Generar rutinas
    # =========================================================================

    def test_trn_010_generar_rutina_con_auth_valida(self):
        """TC-TRN-010: Generar rutina con autorización válida (RF-18, R3)."""
        response = self.client.post("/routines/generate", headers=self.headers, json={
            "id_workout_program": 1,
            "intensity_level": "MEDIUM",
            "total_exercises": 10,
            "cardio_ratio": 0.2,
            "strength_ratio": 0.6,
            "flexibility_ratio": 0.2
        })
        self.assertEqual(response.status_code, 201)
        data = response.json()
        self.assertIn("id_routine", data)
        self.assertEqual(data["id_workout_program"], 1)
        self.assertEqual(data["id_trainer_creator"], 2)
        self.assertEqual(data["status"], "PENDING_REVIEW")

    def test_trn_011_generar_rutina_sin_auth_falla(self):
        """TC-TRN-011: Generar rutina sin autorización falla (R3)."""
        # Entrenador sin can_generate en programa 4 (Laura Jiménez ID=7)
        login_resp = self.client.post("/auth/login", json={
            "email": "laura.jimenez@ejemplo.com",
            "password": "password123"
        })
        self.assertEqual(login_resp.status_code, 200)
        token = login_resp.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        response = self.client.post("/routines/generate", headers=headers, json={
            "id_workout_program": 4,
            "intensity_level": "MEDIUM",
            "total_exercises": 10,
            "cardio_ratio": 0.2,
            "strength_ratio": 0.6,
            "flexibility_ratio": 0.2
        })
        self.assertEqual(response.status_code, 403)

    def test_trn_012_generar_rutina_parametros_validos(self):
        """TC-TRN-012: Generar rutina con parámetros válidos (RF-21, RF-22)."""
        response = self.client.post("/routines/generate", headers=self.headers, json={
            "id_workout_program": 1,
            "intensity_level": "HIGH",
            "total_exercises": 12,
            "cardio_ratio": 0.15,
            "strength_ratio": 0.7,
            "flexibility_ratio": 0.15
        })
        self.assertEqual(response.status_code, 201)
        data = response.json()
        # Verificar parámetros guardados
        self.assertEqual(data["parameters"]["intensity_level"], "HIGH")
        self.assertEqual(data["parameters"]["total_exercises"], 12)
        self.assertEqual(data["parameters"]["cardio_ratio"], 0.15)
        self.assertEqual(data["parameters"]["strength_ratio"], 0.7)
        self.assertEqual(data["parameters"]["flexibility_ratio"], 0.15)

    def test_trn_013_proporciones_invalidas_rechazadas(self):
        """TC-TRN-013: Proporciones que no suman 1 rechazadas."""
        response = self.client.post("/routines/generate", headers=self.headers, json={
            "id_workout_program": 1,
            "intensity_level": "MEDIUM",
            "total_exercises": 10,
            "cardio_ratio": 0.5,
            "strength_ratio": 0.6,  # Suma = 1.1 > 1
            "flexibility_ratio": 0.2
        })
        self.assertEqual(response.status_code, 422)

    def test_trn_014_total_ejercicios_cero_rechazado(self):
        """TC-TRN-014: Total ejercicios = 0 rechazado."""
        response = self.client.post("/routines/generate", headers=self.headers, json={
            "id_workout_program": 1,
            "intensity_level": "MEDIUM",
            "total_exercises": 0,
            "cardio_ratio": 0.2,
            "strength_ratio": 0.6,
            "flexibility_ratio": 0.2
        })
        self.assertEqual(response.status_code, 422)

    # =========================================================================
    # RF-19: Consultar rutinas de otros entrenadores mismo programa
    # =========================================================================

    def test_trn_015_ver_rutinas_mismo_programa(self):
        """TC-TRN-015: Ver rutinas de otros entrenadores mismo programa (RF-19, R4)."""
        response = self.client.get("/routines?program_id=1", headers=self.headers)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertIn("items", data)
        # Verificar que todas son del programa 1
        for routine in data["items"]:
            self.assertEqual(routine["id_workout_program"], 1)

    # =========================================================================
    # RF-31: Reportes de progreso
    # =========================================================================

    def test_trn_016_ver_reportes_progreso(self):
        """TC-TRN-016: Ver reportes de progreso (RF-31)."""
        response = self.client.get("/reports/client-progress?program_id=1", headers=self.headers)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertIn("items", data)

    # =========================================================================
    # R2: Solo creador reclasifica
    # =========================================================================

    def test_trn_017_solo_creador_reclasifica(self):
        """TC-TRN-017: Solo creador puede reclasificar (R2)."""
        # Ya probado en test_trn_004_clasificar_ejercicio_ajeno_falla
        pass

    # =========================================================================
    # R3: Generar solo con auth vigente
    # =========================================================================

    def test_trn_018_generar_solo_con_auth_vigente(self):
        """TC-TRN-018: Generar solo con auth vigente (R3)."""
        # Ya probado en test_trn_011_generar_rutina_sin_auth_falla
        pass

    # =========================================================================
    # R4: Consultar solo mismo programa
    # =========================================================================

    def test_trn_019_consultar_solo_mismo_programa(self):
        """TC-TRN-019: Consultar rutinas solo mismo programa (R4)."""
        response = self.client.get("/routines?program_id=1", headers=self.headers)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        for routine in data["items"]:
            self.assertEqual(routine["id_workout_program"], 1)

        # No debería poder ver rutinas de programa 4 (no tiene auth)
        response = self.client.get("/routines?program_id=4", headers=self.headers)
        self.assertEqual(response.status_code, 403)


if __name__ == "__main__":
    unittest.main()