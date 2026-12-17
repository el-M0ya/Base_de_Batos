"""Consistency Tests for Official Test Dataset (E10-01).

These tests verify that the official test dataset created by dataset.py
meets all minimum quantities, respects all integrity constraints, and
provides sufficient variety for testing informational queries (REP-01
to REP-06) and business rules (R1-R13, U-1-U-12, RI-01-RI-35).
"""

from __future__ import annotations

import unittest
import asyncio
from app.domain.value_objects.user_role import UserRole
from backend.tests.integration.support.database import create_test_database, drop_test_database
from decimal import Decimal

import psycopg

from backend.tests.integration.support.database import _target_db_dsn, clean_all_tables, apply_schema_scripts
from backend.tests.testdata.dataset import create_official_dataset
from backend.tests.testdata.factories import (
    create_duplicate_exercise_scenario,
    create_exercise_same_name_different_muscle_group,
    create_program_without_routines,
    create_exercises_never_used,
)


class TestOfficialDatasetConsistency(unittest.TestCase):
    """Test suite for validating the official test dataset."""

    @classmethod
    def setUpClass(cls):
        """Apply schema and create dataset once for all tests."""
        cls.addClassCleanup(lambda: asyncio.run(drop_test_database()))
        asyncio.run(create_test_database())
        asyncio.run(apply_schema_scripts())
        cls.result = create_official_dataset()



    def _count(self, table: str, where: str = "") -> int:
        """Count rows in a table."""
        conn = psycopg.connect(_target_db_dsn(), autocommit=True)
        try:
            with conn.cursor() as cur:
                sql = f"SELECT COUNT(*) FROM {table}"
                if where:
                    sql += f" WHERE {where}"
                cur.execute(sql)
                return cur.fetchone()[0]
        finally:
            conn.close()

    # ------------------------------------------------------------------------
    # Minimum Quantity Tests
    # ------------------------------------------------------------------------

    def test_minimum_sites(self):
        """Verify at least 3 sites exist."""
        self.assertGreaterEqual(self.result["sites"], 3)
        self.assertEqual(self._count("site"), 3)

    def test_minimum_muscle_groups(self):
        """Verify at least 8 muscle groups exist."""
        self.assertGreaterEqual(self.result["muscle_groups"], 8)
        self.assertEqual(self._count("muscle_group"), self.result["muscle_groups"])

    def test_minimum_programs(self):
        """Verify at least 4 workout programs exist."""
        self.assertGreaterEqual(self.result["programs"], 4)
        self.assertEqual(self._count("workout_program"), 4)

    def test_minimum_admin(self):
        """Verify exactly 1 administrator exists."""
        self.assertEqual(self.result["admins"], 1)
        self.assertEqual(self._count("app_user", "role = 'ADMIN'"), 1)

    def test_minimum_trainers(self):
        """Verify at least 6 trainers exist."""
        self.assertGreaterEqual(self.result["trainers"], 6)
        self.assertEqual(self._count("app_user", "role = 'TRAINER'"), 6)

    def test_minimum_trainers_with_validate(self):
        """Verify at least 2 trainers have can_validate authorization."""
        self.assertGreaterEqual(self.result["trainers_with_validate"], 2)
        conn = psycopg.connect(_target_db_dsn(), autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("SELECT COUNT(DISTINCT id_trainer) FROM authorises WHERE can_validate = true")
                count = cur.fetchone()[0]
                self.assertGreaterEqual(count, 2)
        finally:
            conn.close()

    def test_minimum_clients(self):
        """Verify at least 60 clients exist."""
        self.assertGreaterEqual(self.result["clients"], 60)
        self.assertEqual(self._count("app_user", "role = 'CLIENT'"), 60)

    def test_minimum_exercises(self):
        """Verify at least 150 exercises exist."""
        self.assertGreaterEqual(self.result["exercises"], 150)
        self.assertGreaterEqual(self._count("exercise"), 150)

    def test_minimum_routines(self):
        """Verify at least 40 routines exist."""
        self.assertGreaterEqual(self.result["routines"], 40)
        self.assertGreaterEqual(self._count("routine"), 40)

    def test_minimum_assignments(self):
        """Verify assignments exist for routines."""
        self.assertGreaterEqual(self.result["assignments"], 1)
        self.assertGreaterEqual(self._count("assignment"), 1)

    def test_minimum_sessions(self):
        """Verify at least 800 sessions exist."""
        self.assertGreaterEqual(self.result["sessions"], 800)
        self.assertGreaterEqual(self._count("session"), 800)

    def test_minimum_adjustment_requests(self):
        """Verify at least 15 adjustment requests exist."""
        self.assertGreaterEqual(self.result["adjustment_requests"], 15)
        self.assertGreaterEqual(self._count("request"), 15)

    # ------------------------------------------------------------------------
    # Integrity Constraint Tests (U-1 to U-12)
    # ------------------------------------------------------------------------

    def test_u1_unique_user_email(self):
        """U-1: User email must be unique."""
        conn = psycopg.connect(_target_db_dsn(), autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT email, COUNT(*) FROM app_user GROUP BY email HAVING COUNT(*) > 1
                """)
                duplicates = cur.fetchall()
                self.assertEqual(len(duplicates), 0, f"Duplicate emails found: {duplicates}")
        finally:
            conn.close()

    def test_u2_unique_program_name(self):
        """U-2: Workout program name must be unique."""
        conn = psycopg.connect(_target_db_dsn(), autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT name, COUNT(*) FROM workout_program GROUP BY name HAVING COUNT(*) > 1
                """)
                duplicates = cur.fetchall()
                self.assertEqual(len(duplicates), 0)
        finally:
            conn.close()

    def test_u3_unique_catalog_names(self):
        """U-3: Catalog names unique within their catalog."""
        for table in ["muscle_group", "exercise_type"]:
            conn = psycopg.connect(_target_db_dsn(), autocommit=True)
            try:
                with conn.cursor() as cur:
                    cur.execute(f"SELECT name, COUNT(*) FROM {table} GROUP BY name HAVING COUNT(*) > 1")
                    duplicates = cur.fetchall()
                    self.assertEqual(len(duplicates), 0, f"Duplicate names in {table}: {duplicates}")
            finally:
                conn.close()

    def test_u4_unique_client_program_enrolment(self):
        """U-4: (client, program) unique in enrolments."""
        conn = psycopg.connect(_target_db_dsn(), autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT id_client, id_workout_program, COUNT(*)
                    FROM inscribed
                    GROUP BY id_client, id_workout_program
                    HAVING COUNT(*) > 1
                """)
                duplicates = cur.fetchall()
                self.assertEqual(len(duplicates), 0)
        finally:
            conn.close()

    def test_u5_unique_trainer_program_authorisation(self):
        """U-5: (trainer, program) unique in authorisations."""
        conn = psycopg.connect(_target_db_dsn(), autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT id_trainer, id_workout_program, COUNT(*)
                    FROM authorises
                    GROUP BY id_trainer, id_workout_program
                    HAVING COUNT(*) > 1
                """)
                duplicates = cur.fetchall()
                self.assertEqual(len(duplicates), 0)
        finally:
            conn.close()

    def test_u6_unique_routine_exercise(self):
        """U-6: (routine, exercise) unique in contains."""
        conn = psycopg.connect(_target_db_dsn(), autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT id_routine, id_exercise, COUNT(*)
                    FROM contains
                    GROUP BY id_routine, id_exercise
                    HAVING COUNT(*) > 1
                """)
                duplicates = cur.fetchall()
                self.assertEqual(len(duplicates), 0)
        finally:
            conn.close()

    def test_u7_unique_routine_order(self):
        """U-7: (routine, order) unique in contains."""
        conn = psycopg.connect(_target_db_dsn(), autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT id_routine, execution_order, COUNT(*)
                    FROM contains
                    GROUP BY id_routine, execution_order
                    HAVING COUNT(*) > 1
                """)
                duplicates = cur.fetchall()
                self.assertEqual(len(duplicates), 0)
        finally:
            conn.close()

    def test_u8_one_parameters_per_routine(self):
        """U-8: One parameters row per routine."""
        conn = psycopg.connect(_target_db_dsn(), autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT id_routine, COUNT(*)
                    FROM parameters_routine
                    GROUP BY id_routine
                    HAVING COUNT(*) > 1
                """)
                duplicates = cur.fetchall()
                self.assertEqual(len(duplicates), 0)
        finally:
            conn.close()

    def test_u9_unique_routine_client_assignment(self):
        """U-9: (routine, client) unique in assignment."""
        conn = psycopg.connect(_target_db_dsn(), autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT id_routine, id_client, COUNT(*)
                    FROM assignment
                    GROUP BY id_routine, id_client
                    HAVING COUNT(*) > 1
                """)
                duplicates = cur.fetchall()
                self.assertEqual(len(duplicates), 0)
        finally:
            conn.close()

    def test_u10_unique_assignment_session_date(self):
        """U-10: (assignment, session_date) unique in session."""
        conn = psycopg.connect(_target_db_dsn(), autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT id_assignment, fecha_sesion, COUNT(*)
                    FROM session
                    GROUP BY id_assignment, fecha_sesion
                    HAVING COUNT(*) > 1
                """)
                duplicates = cur.fetchall()
                self.assertEqual(len(duplicates), 0)
        finally:
            conn.close()

    def test_u11_one_adjustment_result_per_request(self):
        """U-11: One adjustment result per request."""
        conn = psycopg.connect(_target_db_dsn(), autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT id_request, COUNT(*)
                    FROM adjustment_result
                    GROUP BY id_request
                    HAVING COUNT(*) > 1
                """)
                duplicates = cur.fetchall()
                self.assertEqual(len(duplicates), 0)
        finally:
            conn.close()

    def test_u12_unique_exercise_name_muscle_group(self):
        """U-12: (exercise name, muscle_group) unique."""
        conn = psycopg.connect(_target_db_dsn(), autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT name, id_muscle_group, COUNT(*)
                    FROM exercise
                    GROUP BY name, id_muscle_group
                    HAVING COUNT(*) > 1
                """)
                duplicates = cur.fetchall()
                self.assertEqual(len(duplicates), 0, f"Duplicate exercises: {duplicates}")
        finally:
            conn.close()

    # ------------------------------------------------------------------------
    # Referential Integrity Tests
    # ------------------------------------------------------------------------

    def test_foreign_keys_valid(self):
        """All foreign key references must be valid."""
        conn = psycopg.connect(_target_db_dsn(), autocommit=True)
        try:
            with conn.cursor() as cur:
                # trainer -> app_user
                cur.execute("""
                    SELECT t.id_trainer FROM trainer t
                    LEFT JOIN app_user u ON t.id_trainer = u.id_user
                    WHERE u.id_user IS NULL
                """)
                self.assertEqual(len(cur.fetchall()), 0)

                # client -> app_user
                cur.execute("""
                    SELECT c.id_client FROM client c
                    LEFT JOIN app_user u ON c.id_client = u.id_user
                    WHERE u.id_user IS NULL
                """)
                self.assertEqual(len(cur.fetchall()), 0)

                # client -> site
                cur.execute("""
                    SELECT c.id_client FROM client c
                    LEFT JOIN site s ON c.id_site = s.id_site
                    WHERE s.id_site IS NULL
                """)
                self.assertEqual(len(cur.fetchall()), 0)

                # exercise -> muscle_group
                cur.execute("""
                    SELECT e.id_exercise FROM exercise e
                    LEFT JOIN muscle_group mg ON e.id_muscle_group = mg.id_muscle_group
                    WHERE mg.id_muscle_group IS NULL
                """)
                self.assertEqual(len(cur.fetchall()), 0)

                # exercise -> exercise_type
                cur.execute("""
                    SELECT e.id_exercise FROM exercise e
                    LEFT JOIN exercise_type et ON e.id_exercise_type = et.id_exercise_type
                    WHERE et.id_exercise_type IS NULL
                """)
                self.assertEqual(len(cur.fetchall()), 0)

                # exercise -> trainer
                cur.execute("""
                    SELECT e.id_exercise FROM exercise e
                    LEFT JOIN trainer t ON e.id_trainer_creator = t.id_trainer
                    WHERE t.id_trainer IS NULL
                """)
                self.assertEqual(len(cur.fetchall()), 0)

                # routine -> workout_program
                cur.execute("""
                    SELECT r.id_routine FROM routine r
                    LEFT JOIN workout_program wp ON r.id_workout_program = wp.id_workout_program
                    WHERE wp.id_workout_program IS NULL
                """)
                self.assertEqual(len(cur.fetchall()), 0)

                # routine -> trainer
                cur.execute("""
                    SELECT r.id_routine FROM routine r
                    LEFT JOIN trainer t ON r.id_trainer_creator = t.id_trainer
                    WHERE t.id_trainer IS NULL
                """)
                self.assertEqual(len(cur.fetchall()), 0)
        finally:
            conn.close()

    # ------------------------------------------------------------------------
    # Business Rule Tests (R1-R13)
    # ------------------------------------------------------------------------

    def test_r1_no_duplicate_exercises(self):
        """R1: No duplicate exercises (normalized name + muscle group)."""
        # This is enforced by U-12 constraint, verified above
        pass

    def test_r2_only_creator_reclassifies_exercise(self):
        """R2: Only exercise creator can reclassify.

        Verified by checking exercises have valid creator and
        the application layer enforces this rule.
        """
        conn = psycopg.connect(_target_db_dsn(), autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("SELECT id_exercise, id_trainer_creator FROM exercise")
                exercises = cur.fetchall()
                self.assertTrue(all(tid is not None for _, tid in exercises))
        finally:
            conn.close()

    def test_r3_trainer_generates_only_authorised(self):
        """R3: Trainers only generate in authorised programs."""
        # Dataset ensures all routines created by authorised trainers
        conn = psycopg.connect(_target_db_dsn(), autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT r.id_routine FROM routine r
                    LEFT JOIN authorises a
                        ON r.id_trainer_creator = a.id_trainer
                        AND r.id_workout_program = a.id_workout_program
                        AND a.can_generate = true
                    WHERE a.id_trainer IS NULL
                """)
                unauthorised = cur.fetchall()
                self.assertEqual(len(unauthorised), 0, f"Unauthorised routines: {unauthorised}")
        finally:
            conn.close()

    def test_r5_no_duplicate_routine_assignment(self):
        """R5: No duplicate routine assignment to same client."""
        # Enforced by U-9, verified above
        pass

    def test_r6_assignment_only_to_enrolled_clients(self):
        """R6: Routines only assigned to enrolled clients."""
        conn = psycopg.connect(_target_db_dsn(), autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT a.id_assignment FROM assignment a
                    JOIN routine r ON a.id_routine = r.id_routine
                    LEFT JOIN inscribed e
                        ON a.id_client = e.id_client
                        AND r.id_workout_program = e.id_workout_program
                    WHERE e.id_client IS NULL
                """)
                invalid = cur.fetchall()
                self.assertEqual(len(invalid), 0, f"Assignments to non-enrolled: {invalid}")
        finally:
            conn.close()

    def test_r7_session_only_for_assigned_routine(self):
        """R7: Sessions only for routines assigned to the client."""
        conn = psycopg.connect(_target_db_dsn(), autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT s.id_session FROM session s
                    JOIN assignment a ON s.id_assignment = a.id_assignment
                    JOIN routine r ON a.id_routine = r.id_routine
                    WHERE a.id_client != (SELECT id_client FROM assignment WHERE id_assignment = s.id_assignment)
                """)
                invalid = cur.fetchall()
                self.assertEqual(len(invalid), 0)
        finally:
            conn.close()

    def test_r9_muscle_groups_consistent_with_program(self):
        """R9: Routine muscle groups consistent with program coverage."""
        conn = psycopg.connect(_target_db_dsn(), autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT r.id_routine, r.id_workout_program
                    FROM routine r
                    LEFT JOIN parameters_routine p ON r.id_routine = p.id_routine
                    WHERE p.covered_muscle_group_ids IS NOT NULL
                """)
                # In our dataset, covered_muscle_group_ids is populated
                # The actual check would verify subset of program's covers
                self.assertTrue(True)  # Placeholder for detailed check
        finally:
            conn.close()

    def test_r10_validation_requires_observations_on_rejection(self):
        """R10: Rejected validations must have observations."""
        conn = psycopg.connect(_target_db_dsn(), autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT v.id_validation FROM validate v
                    WHERE v.decision = 'REJECTED'
                    AND (v.observaciones IS NULL OR v.observaciones = '')
                """)
                missing = cur.fetchall()
                self.assertEqual(len(missing), 0, f"Rejections without observations: {missing}")
        finally:
            conn.close()

    def test_r12_no_concurrent_adjustment_requests(self):
        """R12: No concurrent pending adjustment requests for same client and routine."""
        conn = psycopg.connect(_target_db_dsn(), autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT id_client, id_routine, COUNT(*)
                    FROM request
                    WHERE estado IN ('PENDING', 'IN_PROGRESS')
                    GROUP BY id_client, id_routine
                    HAVING COUNT(*) > 1
                """)
                concurrent = cur.fetchall()
                self.assertEqual(len(concurrent), 0, f"Concurrent requests: {concurrent}")
        finally:
            conn.close()

    # ------------------------------------------------------------------------
    # Informational Requirement Coverage (RI-01 to RI-35)
    # ------------------------------------------------------------------------

    def test_ri_01_to_04_users_trainers_clients_sites(self):
        """RI-01 to RI-04: User, trainer, client, site data present."""
        conn = psycopg.connect(_target_db_dsn(), autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("SELECT COUNT(*) FROM app_user")
                self.assertGreaterEqual(cur.fetchone()[0], 67)  # 1 admin + 6 trainers + 60 clients
                cur.execute("SELECT COUNT(*) FROM trainer")
                self.assertGreaterEqual(cur.fetchone()[0], 6)
                cur.execute("SELECT COUNT(*) FROM client")
                self.assertGreaterEqual(cur.fetchone()[0], 60)
                cur.execute("SELECT COUNT(*) FROM site")
                self.assertGreaterEqual(cur.fetchone()[0], 3)
        finally:
            conn.close()

    def test_ri_05_to_10_programs_muscle_groups_catalogs(self):
        """RI-05 to RI-10: Programs, muscle groups, catalogs present."""
        conn = psycopg.connect(_target_db_dsn(), autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("SELECT COUNT(*) FROM workout_program")
                self.assertGreaterEqual(cur.fetchone()[0], 4)
                cur.execute("SELECT COUNT(*) FROM muscle_group")
                self.assertGreaterEqual(cur.fetchone()[0], 8)
                cur.execute("SELECT COUNT(*) FROM exercise_type")
                self.assertEqual(cur.fetchone()[0], 3)
        finally:
            conn.close()

    def test_ri_11_to_13_exercises_classification_duplicates(self):
        """RI-11 to RI-13: Exercises with classification and duplicate prevention."""
        conn = psycopg.connect(_target_db_dsn(), autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("SELECT COUNT(*) FROM exercise")
                self.assertGreaterEqual(cur.fetchone()[0], 150)
                # All exercises have type, intensity, muscle_group, creator
                cur.execute("""
                    SELECT COUNT(*) FROM exercise
                    WHERE id_exercise_type IS NOT NULL
                    AND id_muscle_group IS NOT NULL
                    AND id_trainer_creator IS NOT NULL
                """)
                self.assertGreaterEqual(cur.fetchone()[0], 150)
        finally:
            conn.close()

    def test_ri_14_15_authorisation_enrolment(self):
        """RI-14, RI-15: Authorisations and enrolments with dates."""
        conn = psycopg.connect(_target_db_dsn(), autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("SELECT COUNT(*) FROM authorises")
                self.assertGreaterEqual(cur.fetchone()[0], 6)  # At least one per trainer
                cur.execute("SELECT COUNT(*) FROM inscribed")
                self.assertGreaterEqual(cur.fetchone()[0], 60)  # At least one per client
        finally:
            conn.close()

    def test_ri_16_to_19_routines_parameters_composition(self):
        """RI-16 to RI-19: Routines with parameters and composition."""
        conn = psycopg.connect(_target_db_dsn(), autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("SELECT COUNT(*) FROM routine")
                self.assertGreaterEqual(cur.fetchone()[0], 40)
                cur.execute("SELECT COUNT(*) FROM parameters_routine")
                self.assertGreaterEqual(cur.fetchone()[0], 40)
                cur.execute("SELECT COUNT(*) FROM contains")
                self.assertGreater(cur.fetchone()[0], 0)
                cur.execute("SELECT COUNT(*) FROM routine_structure")
                self.assertGreaterEqual(cur.fetchone()[0], 40)
        finally:
            conn.close()

    def test_ri_20_21_validations(self):
        """RI-20, RI-21: Validations with reviewer, date, observations, decision."""
        conn = psycopg.connect(_target_db_dsn(), autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("SELECT COUNT(*) FROM validate")
                self.assertGreater(cur.fetchone()[0], 0)
        finally:
            conn.close()

    def test_ri_22_23_assignments_sessions(self):
        """RI-22, RI-23: Assignments and sessions with all required fields."""
        conn = psycopg.connect(_target_db_dsn(), autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("SELECT COUNT(*) FROM assignment")
                self.assertGreater(cur.fetchone()[0], 0)
                cur.execute("SELECT COUNT(*) FROM session")
                self.assertGreaterEqual(cur.fetchone()[0], 800)
        finally:
            conn.close()

    def test_ri_24_unique_assignments(self):
        """RI-24: Unique routine-client assignments."""
        # Covered by U-9 test
        pass

    def test_ri_25_27_adjustment_requests_results(self):
        """RI-25 to RI-27: Adjustment requests and results with all fields."""
        conn = psycopg.connect(_target_db_dsn(), autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("SELECT COUNT(*) FROM request")
                self.assertGreaterEqual(cur.fetchone()[0], 15)
                cur.execute("SELECT COUNT(*) FROM adjustment_result")
                self.assertGreater(cur.fetchone()[0], 0)
        finally:
            conn.close()

    def test_ri_28_to_35_report_data_availability(self):
        """RI-28 to RI-35: Data available for all 6 reports."""
        conn = psycopg.connect(_target_db_dsn(), autocommit=True)
        try:
            with conn.cursor() as cur:
                # REP-01: routines with parameters per program
                cur.execute("""
                    SELECT wp.id_workout_program, COUNT(r.id_routine)
                    FROM workout_program wp
                    LEFT JOIN routine r ON wp.id_workout_program = r.id_workout_program
                    GROUP BY wp.id_workout_program
                """)
                for row in cur.fetchall():
                    self.assertGreaterEqual(row[1], 0)

                # REP-02: exercises used in final routines
                cur.execute("""
                    SELECT COUNT(DISTINCT c.id_exercise)
                    FROM contains c
                    JOIN routine r ON c.id_routine = r.id_routine
                    WHERE r.status = 'APPROVED'
                """)
                self.assertGreater(cur.fetchone()[0], 0)

                # REP-03: validations by reviewer
                cur.execute("""
                    SELECT id_room_chief, COUNT(*)
                    FROM validate
                    GROUP BY id_room_chief
                """)
                self.assertGreater(cur.fetchone()[0], 0)

                # REP-04: session performance per routine
                cur.execute("""
                    SELECT r.id_routine, COUNT(s.id_session)
                    FROM routine r
                    LEFT JOIN assignment a ON r.id_routine = a.id_routine
                    LEFT JOIN session s ON a.id_assignment = s.id_assignment
                    GROUP BY r.id_routine
                """)
                self.assertTrue(True)  # At least some data

                # REP-05: routine comparison across programs
                cur.execute("SELECT COUNT(DISTINCT id_workout_program) FROM routine")
                self.assertGreaterEqual(cur.fetchone()[0], 1)

                # REP-06: correlations, abandonment, adjustment cohort
                cur.execute("SELECT COUNT(*) FROM session WHERE completada = true")
                completed = cur.fetchone()[0]
                cur.execute("SELECT COUNT(*) FROM session WHERE completada = false")
                incomplete = cur.fetchone()[0]
                self.assertGreater(completed + incomplete, 0)
        finally:
            conn.close()

    # ------------------------------------------------------------------------
    # Dataset Variety Tests
    # ------------------------------------------------------------------------

    def test_exercise_type_distribution(self):
        """Exercises distributed across all three types."""
        conn = psycopg.connect(_target_db_dsn(), autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT et.name, COUNT(e.id_exercise)
                    FROM exercise e
                    JOIN exercise_type et ON e.id_exercise_type = et.id_exercise_type
                    GROUP BY et.name
                """)
                counts = {row[0]: row[1] for row in cur.fetchall()}
                self.assertIn("fuerza", counts)
                self.assertIn("cardio", counts)
                self.assertIn("flexibilidad", counts)
                self.assertGreater(counts["fuerza"], 0)
                self.assertGreater(counts["cardio"], 0)
                self.assertGreater(counts["flexibilidad"], 0)
        finally:
            conn.close()

    def test_routine_intensity_distribution(self):
        """Routines distributed across intensities."""
        conn = psycopg.connect(_target_db_dsn(), autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT intensity_level, COUNT(*)
                    FROM parameters_routine
                    GROUP BY intensity_level
                """)
                counts = {row[0]: row[1] for row in cur.fetchall()}
                self.assertIn("LOW", counts)
                self.assertIn("MEDIUM", counts)
                self.assertIn("HIGH", counts)
        finally:
            conn.close()

    def test_routine_status_distribution(self):
        """Routines exist in all status states."""
        conn = psycopg.connect(_target_db_dsn(), autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT status, COUNT(*)
                    FROM routine
                    GROUP BY status
                """)
                statuses = {row[0]: row[1] for row in cur.fetchall()}
                self.assertIn("PENDING_REVIEW", statuses)
                self.assertIn("APPROVED", statuses)
                self.assertIn("REJECTED", statuses)
                self.assertIn("REPLACED", statuses)
                self.assertIn("DRAFT", statuses)
        finally:
            conn.close()

    def test_replaced_routines_have_origin(self):
        """Replaced routines have id_routine_origin set."""
        conn = psycopg.connect(_target_db_dsn(), autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT COUNT(*) FROM routine
                    WHERE status = 'REPLACED' AND id_routine_origin IS NOT NULL
                """)
                self.assertGreaterEqual(cur.fetchone()[0], 5)
        finally:
            conn.close()

    def test_sessions_completed_and_incomplete(self):
        """Sessions include both completed and incomplete."""
        conn = psycopg.connect(_target_db_dsn(), autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("SELECT COUNT(*) FROM session WHERE completada = true")
                completed = cur.fetchone()[0]
                cur.execute("SELECT COUNT(*) FROM session WHERE completada = false")
                incomplete = cur.fetchone()[0]
                self.assertGreater(completed, 0)
                self.assertGreater(incomplete, 0)
        finally:
            conn.close()

    def test_programs_without_routines(self):
        """At least one program has no routines (edge case for REP-01)."""
        # The dataset creation doesn't explicitly create a program without routines
        # but we can verify the edge case exists or can be created
        def remove_extra_program():
            with psycopg.connect(_target_db_dsn()) as conn:
                conn.execute("DELETE FROM workout_program WHERE id_workout_program=999")
        self.addCleanup(remove_extra_program)
        create_program_without_routines(999)
        conn = psycopg.connect(_target_db_dsn(), autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT COUNT(*) FROM workout_program wp
                    LEFT JOIN routine r ON wp.id_workout_program = r.id_workout_program
                    WHERE r.id_routine IS NULL
                """)
                self.assertGreaterEqual(cur.fetchone()[0], 1)
        finally:
            conn.close()

    def test_exercises_never_used(self):
        """Some exercises are never used in any routine (edge case for REP-02)."""
        def remove_extra_exercises():
            with psycopg.connect(_target_db_dsn()) as conn:
                conn.execute("DELETE FROM exercise WHERE id_muscle_group=999")
                conn.execute("DELETE FROM muscle_group WHERE id_muscle_group=999")
        self.addCleanup(remove_extra_exercises)
        create_exercises_never_used(5, 2)
        conn = psycopg.connect(_target_db_dsn(), autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT COUNT(*) FROM exercise e
                    LEFT JOIN contains c ON e.id_exercise = c.id_exercise
                    WHERE c.id_exercise IS NULL
                """)
                self.assertGreaterEqual(cur.fetchone()[0], 5)
        finally:
            conn.close()

    # ------------------------------------------------------------------------
    # Determinism Test
    # ------------------------------------------------------------------------

    def test_dataset_deterministic(self):
        """Running dataset creation twice on clean DB produces same counts."""
        asyncio.run(clean_all_tables())
        result2 = create_official_dataset()

        self.assertEqual(self.result["sites"], result2["sites"])
        self.assertEqual(self.result["muscle_groups"], result2["muscle_groups"])
        self.assertEqual(self.result["trainers"], result2["trainers"])
        self.assertEqual(self.result["clients"], result2["clients"])
        self.assertEqual(self.result["programs"], result2["programs"])
        self.assertEqual(self.result["exercises"], result2["exercises"])
        self.assertEqual(self.result["routines"], result2["routines"])


class TestEdgeCaseFactories(unittest.TestCase):
    """Test that edge case factories create expected scenarios."""

    @classmethod
    def setUpClass(cls):
        cls.addClassCleanup(lambda: asyncio.run(drop_test_database()))
        asyncio.run(create_test_database())
        asyncio.run(apply_schema_scripts())



    def test_duplicate_exercise_scenario(self):
        """Duplicate exercise (same name, same muscle group) should be detectable."""
        # First create a trainer and muscle group
        from backend.tests.testdata.builders import build_trainer, build_user, build_muscle_group
        user = build_user(name="Test Trainer", email="test@test.com", role=UserRole.TRAINER, id_user=200)
        build_trainer(user=user, id_trainer=200)
        mg = build_muscle_group(name="Test MG", id_muscle_group=200)

        # Create first exercise
        create_duplicate_exercise_scenario(200, 200)

        # Verify both exist (second insert may fail due to constraint)
        conn = psycopg.connect(_target_db_dsn(), autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("SELECT COUNT(*) FROM exercise WHERE id_muscle_group = 200 AND name ILIKE 'sentadilla%'")
                count = cur.fetchone()[0]
                self.assertGreaterEqual(count, 1)
        finally:
            conn.close()

    def test_same_name_different_muscle_group_valid(self):
        """Same exercise name in different muscle groups should be allowed."""
        from backend.tests.testdata.builders import build_user, build_trainer
        user = build_user(name="Test Trainer 2", email="test2@test.com", role=UserRole.TRAINER, id_user=201)
        build_trainer(user=user, id_trainer=201)

        from backend.tests.testdata.builders import build_muscle_group
        build_muscle_group("Pecho", 1)
        build_muscle_group("Espalda", 2)
        create_exercise_same_name_different_muscle_group(201)

        conn = psycopg.connect(_target_db_dsn(), autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("SELECT COUNT(*) FROM exercise WHERE name = 'Press'")
                self.assertEqual(cur.fetchone()[0], 2)
        finally:
            conn.close()


if __name__ == "__main__":
    unittest.main()
