"""Pruebas de Aceptación - Perfil Administrador (E10-04).

Tests de aceptación para el perfil Administrador cubriendo RF-01 a RF-28
y reglas de negocio R1, R5, R6, R10, R12.
"""

import unittest
from datetime import date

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


class TestAcceptanceAdmin(unittest.TestCase):
    """Pruebas de aceptación para el perfil Administrador."""

    @classmethod
    def setUpClass(cls):
        """Configurar BD de pruebas y cargar dataset oficial."""
        # Aplicar schema y cargar datos
        import asyncio
        asyncio.run(apply_schema_scripts())
        cls.dataset_result = load_official_dataset()

        # Crear cliente de prueba
        cls.client = TestClient(app)

        # Login como admin (del dataset oficial)
        # El dataset crea admin con email admin@ejemplo.com
        login_data = {"email": "admin@ejemplo.com", "password": "password123"}
        response = cls.client.post("/auth/login", json=login_data)
        assert response.status_code == 200, f"Login falló: {response.text}"
        cls.admin_token = response.json()["access_token"]
        cls.admin_headers = {"Authorization": f"Bearer {cls.admin_token}"}

    @classmethod
    def tearDownClass(cls):
        """Limpiar BD después de todas las pruebas."""
        clean_all_tables()

    def setUp(self):
        """Configuración antes de cada test."""
        self.client = TestClient(app)
        self.headers = self.admin_headers

    # =========================================================================
    # RF-01: Autenticación
    # =========================================================================

    def test_adm_001_login_exitoso(self):
        """TC-ADM-001: Login admin exitoso."""
        response = self.client.post("/auth/login", json={
            "email": "admin@ejemplo.com",
            "password": "password123"
        })
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertIn("access_token", data)
        self.assertEqual(data["token_type"], "bearer")

    def test_adm_002_login_credenciales_invalidas(self):
        """TC-ADM-002: Login con credenciales inválidas."""
        response = self.client.post("/auth/login", json={
            "email": "admin@ejemplo.com",
            "password": "wrong_password"
        })
        self.assertEqual(response.status_code, 401)

    def test_adm_003_login_usuario_inactivo(self):
        """TC-ADM-003: Login con usuario inactivo."""
        # Crear usuario inactivo directamente en BD
        import psycopg
        dsn = f"host={TEST_DB_HOST} port={TEST_DB_PORT} dbname={TEST_DB_NAME} user={TEST_DB_USER} password={TEST_DB_PASSWORD}"
        conn = psycopg.connect(dsn, autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("""
                    INSERT INTO app_user (name, email, password_hash, role, is_active)
                    VALUES ('Usuario Inactivo', 'inactivo@ejemplo.com', '$2b$12$hash', 'ADMIN', FALSE)
                    RETURNING id_user
                """)
                inactive_id = cur.fetchone()[0]
        finally:
            conn.close()

        response = self.client.post("/auth/login", json={
            "email": "inactivo@ejemplo.com",
            "password": "password123"
        })
        self.assertEqual(response.status_code, 401)

    # =========================================================================
    # RF-03: Gestión de cuentas de usuario
    # =========================================================================

    def test_adm_004_listar_usuarios(self):
        """TC-ADM-004: Listar usuarios (paginado, filtros)."""
        response = self.client.get("/users", headers=self.headers)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertIn("items", data)
        self.assertIn("total", data)
        self.assertGreaterEqual(data["total"], 67)  # 1 admin + 6 trainers + 60 clients

    def test_adm_005_crear_entrenador(self):
        """TC-ADM-005: Crear entrenador."""
        response = self.client.post("/users", headers=self.headers, json={
            "name": "Nuevo Entrenador",
            "email": "nuevo.trainer@ejemplo.com",
            "password": "password123",
            "role": "TRAINER",
            "specialty": "FUERZA"
        })
        self.assertEqual(response.status_code, 201)
        data = response.json()
        self.assertEqual(data["role"], "TRAINER")
        self.assertEqual(data["specialty"], "FUERZA")

    def test_adm_006_crear_cliente(self):
        """TC-ADM-006: Crear cliente."""
        response = self.client.post("/users", headers=self.headers, json={
            "name": "Nuevo Cliente",
            "email": "nuevo.cliente@ejemplo.com",
            "password": "password123",
            "role": "CLIENT",
            "age": 25,
            "id_site": 1
        })
        self.assertEqual(response.status_code, 201)
        data = response.json()
        self.assertEqual(data["role"], "CLIENT")
        self.assertEqual(data["age"], 25)

    def test_adm_007_modificar_usuario(self):
        """TC-ADM-007: Modificar usuario existente."""
        # Primero crear un usuario
        create_resp = self.client.post("/users", headers=self.headers, json={
            "name": "Usuario Test",
            "email": "test.modificar@ejemplo.com",
            "password": "password123",
            "role": "CLIENT",
            "age": 30,
            "id_site": 1
        })
        self.assertEqual(create_resp.status_code, 201)
        user_id = create_resp.json()["id_user"]

        # Modificar
        response = self.client.patch(f"/users/{user_id}", headers=self.headers, json={
            "name": "Usuario Modificado",
            "age": 31
        })
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["name"], "Usuario Modificado")
        self.assertEqual(data["age"], 31)

    def test_adm_008_desactivar_usuario(self):
        """TC-ADM-008: Desactivar usuario."""
        create_resp = self.client.post("/users", headers=self.headers, json={
            "name": "Usuario Desactivar",
            "email": "desactivar@ejemplo.com",
            "password": "password123",
            "role": "CLIENT",
            "age": 28,
            "id_site": 1
        })
        self.assertEqual(create_resp.status_code, 201)
        user_id = create_resp.json()["id_user"]

        # Desactivar (PATCH con is_active=false)
        response = self.client.patch(f"/users/{user_id}", headers=self.headers, json={
            "is_active": False
        })
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertFalse(data["is_active"])

        # Verificar que no puede loguearse
        login_resp = self.client.post("/auth/login", json={
            "email": "desactivar@ejemplo.com",
            "password": "password123"
        })
        self.assertEqual(login_resp.status_code, 401)

    def test_adm_009_email_duplicado_rechazado(self):
        """TC-ADM-009: Email duplicado rechazado (U-1)."""
        self.client.post("/users", headers=self.headers, json={
            "name": "Usuario 1",
            "email": "duplicado@ejemplo.com",
            "password": "password123",
            "role": "CLIENT",
            "age": 25,
            "id_site": 1
        })
        response = self.client.post("/users", headers=self.headers, json={
            "name": "Usuario 2",
            "email": "duplicado@ejemplo.com",
            "password": "password123",
            "role": "CLIENT",
            "age": 30,
            "id_site": 1
        })
        self.assertEqual(response.status_code, 409)

    # =========================================================================
    # RF-06: Gestión de sedes
    # =========================================================================

    def test_adm_010_crear_sede(self):
        """TC-ADM-010: Crear sede."""
        response = self.client.post("/sites", headers=self.headers, json={
            "name": "Nueva Sede",
            "address": "Calle Nueva 456"
        })
        self.assertEqual(response.status_code, 201)
        data = response.json()
        self.assertEqual(data["name"], "Nueva Sede")

    def test_adm_011_sede_nombre_duplicado(self):
        """TC-ADM-011: Nombre de sede duplicado rechazado (U-3)."""
        self.client.post("/sites", headers=self.headers, json={
            "name": "Sede Duplicada",
            "address": "Dirección 1"
        })
        response = self.client.post("/sites", headers=self.headers, json={
            "name": "Sede Duplicada",
            "address": "Dirección 2"
        })
        self.assertEqual(response.status_code, 409)

    # =========================================================================
    # RF-08, RF-09, RF-10: Programas y grupos musculares
    # =========================================================================

    def test_adm_012_crear_programa(self):
        """TC-ADM-012: Crear programa de entrenamiento."""
        response = self.client.post("/training-programs", headers=self.headers, json={
            "name": "Nuevo Programa",
            "objective": "Objetivo de prueba"
        })
        self.assertEqual(response.status_code, 201)
        data = response.json()
        self.assertEqual(data["name"], "Nuevo Programa")

    def test_adm_013_crear_grupo_muscular(self):
        """TC-ADM-013: Crear grupo muscular."""
        response = self.client.post("/muscle-groups", headers=self.headers, json={
            "name": "Nuevo Grupo"
        })
        self.assertEqual(response.status_code, 201)
        data = response.json()
        self.assertEqual(data["name"], "Nuevo Grupo")

    def test_adm_014_asignar_mg_a_programa(self):
        """TC-ADM-014: Asignar grupo muscular a programa (RF-10)."""
        # Crear programa y MG
        prog_resp = self.client.post("/training-programs", headers=self.headers, json={
            "name": "Prog Test MG",
            "objective": "Test"
        })
        prog_id = prog_resp.json()["id_workout_program"]

        mg_resp = self.client.post("/muscle-groups", headers=self.headers, json={
            "name": "MG Test"
        })
        mg_id = mg_resp.json()["id_muscle_group"]

        # Asignar
        response = self.client.post(
            f"/training-programs/{prog_id}/muscle-groups",
            headers=self.headers,
            json={"id_muscle_group": mg_id}
        )
        self.assertEqual(response.status_code, 201)

    # =========================================================================
    # RF-14: Prevenir ejercicios duplicados (U-12, R1)
    # =========================================================================

    def test_adm_015_ejercicio_duplicado_mismo_mg(self):
        """TC-ADM-015: Ejercicio duplicado mismo MG rechazado (U-12, R1)."""
        # El dataset ya tiene ejercicios, intentar crear duplicado
        # Buscar un ejercicio existente
        import psycopg
        dsn = f"host={TEST_DB_HOST} port={TEST_DB_PORT} dbname={TEST_DB_NAME} user={TEST_DB_USER} password={TEST_DB_PASSWORD}"
        conn = psycopg.connect(dsn, autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT e.name, mg.name as mg_name, e.id_exercise_type
                    FROM exercise e
                    JOIN muscle_group mg ON e.id_muscle_group = mg.id_muscle_group
                    LIMIT 1
                """)
                row = cur.fetchone()
                if row:
                    name, mg_name, ex_type_id = row
                    # Intentar crear duplicado (mismo nombre normalizado, mismo MG)
                    response = self.client.post("/exercises", headers=self.headers, json={
                        "name": name.upper(),  # Diferente caso, mismo normalizado
                        "description": "Duplicado",
                        "id_exercise_type": ex_type_id,
                        "id_muscle_group": mg_id if (mg_id := self._get_mg_id(mg_name)) else 1,
                        "intensity": "alto"
                    })
                    # Debe rechazar por U-12
                    self.assertEqual(response.status_code, 409)
        finally:
            conn.close()

    def _get_mg_id(self, name):
        import psycopg
        dsn = f"host={TEST_DB_HOST} port={TEST_DB_PORT} dbname={TEST_DB_NAME} user={TEST_DB_USER} password={TEST_DB_PASSWORD}"
        conn = psycopg.connect(dsn, autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("SELECT id_muscle_group FROM muscle_group WHERE name = %s", (name,))
                row = cur.fetchone()
                return row[0] if row else 1
        finally:
            conn.close()

    # =========================================================================
    # RF-16: Autorizar entrenadores
    # =========================================================================

    def test_adm_016_autorizar_entrenador(self):
        """TC-ADM-016: Autorizar entrenador en programa (RF-16)."""
        response = self.client.post("/authorisations", headers=self.headers, json={
            "id_trainer": 2,
            "id_workout_program": 1,
            "can_generate": True,
            "can_validate": True
        })
        self.assertEqual(response.status_code, 201)
        data = response.json()
        self.assertTrue(data["can_generate"])
        self.assertTrue(data["can_validate"])

    def test_adm_017_autorizacion_duplicada(self):
        """TC-ADM-017: Autorización duplicada rechazada (U-5)."""
        self.client.post("/authorisations", headers=self.headers, json={
            "id_trainer": 2,
            "id_workout_program": 1,
            "can_generate": True,
            "can_validate": False
        })
        response = self.client.post("/authorisations", headers=self.headers, json={
            "id_trainer": 2,
            "id_workout_program": 1,
            "can_generate": False,
            "can_validate": True
        })
        self.assertEqual(response.status_code, 409)

    # =========================================================================
    # RF-17: Inscribir clientes
    # =========================================================================

    def test_adm_018_inscribir_cliente(self):
        """TC-ADM-018: Inscribir cliente en programa (RF-17)."""
        response = self.client.post("/enrolments", headers=self.headers, json={
            "id_client": 100,
            "id_workout_program": 1
        })
        self.assertEqual(response.status_code, 201)

    def test_adm_019_inscripcion_duplicada(self):
        """TC-ADM-019: Inscripción duplicada rechazada (U-4)."""
        self.client.post("/enrolments", headers=self.headers, json={
            "id_client": 100,
            "id_workout_program": 1
        })
        response = self.client.post("/enrolments", headers=self.headers, json={
            "id_client": 100,
            "id_workout_program": 1
        })
        self.assertEqual(response.status_code, 409)

    # =========================================================================
    # RF-28: Asignar rutinas a clientes
    # =========================================================================

    def test_adm_020_asignar_rutina_valida(self):
        """TC-ADM-020: Asignar rutina aprobada a cliente inscrito (RF-28)."""
        # Buscar una rutina APROBADA y un cliente inscrito en su programa
        import psycopg
        dsn = f"host={TEST_DB_HOST} port={TEST_DB_PORT} dbname={TEST_DB_NAME} user={TEST_DB_USER} password={TEST_DB_PASSWORD}"
        conn = psycopg.connect(dsn, autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT r.id_routine, r.id_workout_program, c.id_client
                    FROM routine r
                    JOIN assignment a ON r.id_routine = a.id_routine
                    JOIN client c ON a.id_client = c.id_client
                    WHERE r.status = 'APPROVED'
                    LIMIT 1
                """)
                row = cur.fetchone()
                if row:
                    routine_id, prog_id, client_id = row
                    response = self.client.post("/assignments", headers=self.headers, json={
                        "id_routine": routine_id,
                        "id_client": client_id
                    })
                    self.assertEqual(response.status_code, 201)
        finally:
            conn.close()

    def test_adm_021_asignacion_duplicada_rechazada(self):
        """TC-ADM-021: Asignación duplicada rechazada (U-9, R5)."""
        # Intentar asignar la misma rutina al mismo cliente dos veces
        import psycopg
        dsn = f"host={TEST_DB_HOST} port={TEST_DB_PORT} dbname={TEST_DB_NAME} user={TEST_DB_USER} password={TEST_DB_PASSWORD}"
        conn = psycopg.connect(dsn, autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT r.id_routine, c.id_client
                    FROM routine r
                    JOIN assignment a ON r.id_routine = a.id_routine
                    JOIN client c ON a.id_client = c.id_client
                    WHERE r.status = 'APPROVED'
                    LIMIT 1
                """)
                row = cur.fetchone()
                if row:
                    routine_id, client_id = row
                    # Primera asignación (debería existir del dataset)
                    # Segunda asignación
                    response = self.client.post("/assignments", headers=self.headers, json={
                        "id_routine": routine_id,
                        "id_client": client_id
                    })
                    self.assertEqual(response.status_code, 409)
        finally:
            conn.close()

    def test_adm_022_asignar_sin_inscripcion_rechazado(self):
        """TC-ADM-022: Asignar a cliente no inscrito rechazado (R6)."""
        # Buscar rutina y cliente NO inscrito en ese programa
        import psycopg
        dsn = f"host={TEST_DB_HOST} port={TEST_DB_PORT} dbname={TEST_DB_NAME} user={TEST_DB_USER} password={TEST_DB_PASSWORD}"
        conn = psycopg.connect(dsn, autocommit=True)
        try:
            with conn.cursor() as cur:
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
                    self.assertEqual(response.status_code, 403)
        finally:
            conn.close()


if __name__ == "__main__":
    unittest.main()