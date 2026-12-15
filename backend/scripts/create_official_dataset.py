#!/usr/bin/env python3
"""Script to create the official test dataset (E10-01).

This script connects to the test database (basedebatos_test) and creates
the complete official dataset using the builders from backend.tests.testdata.
"""

import sys
import os

# Add the repository root to Python path
REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, REPO_ROOT)

# Override the database connection BEFORE importing any test modules
import backend.tests.integration.support.database as db_support

# Patch the test database constants
db_support.TEST_DB_HOST = os.environ.get('TEST_DB_HOST', 'basedebatos-postgres')
db_support.TEST_DB_PORT = int(os.environ.get('TEST_DB_PORT', '5432'))
db_support.TEST_DB_NAME = os.environ.get('TEST_DB_NAME', 'basedebatos_test')
db_support.TEST_DB_USER = os.environ.get('TEST_DB_USER', 'basedebatos')
db_support.TEST_DB_PASSWORD = os.environ.get('TEST_DB_PASSWORD', 'basedebatos')

# Also patch the DSN functions to use the updated constants
def _patched_target_db_dsn() -> str:
    return (
        f"host={db_support.TEST_DB_HOST} port={db_support.TEST_DB_PORT} "
        f"dbname={db_support.TEST_DB_NAME} user={db_support.TEST_DB_USER} password={db_support.TEST_DB_PASSWORD}"
    )

db_support._target_db_dsn = _patched_target_db_dsn

# Now import the dataset module (which imports builders which imports _target_db_dsn)
from backend.tests.testdata.dataset import create_official_dataset
import psycopg

def truncate_all_tables():
    """Truncate all tables in the test database to ensure clean state."""
    dsn = _patched_target_db_dsn()
    conn = psycopg.connect(dsn, autocommit=True)
    try:
        with conn.cursor() as cur:
            cur.execute("""
                TRUNCATE TABLE site, muscle_group, workout_program, exercise_type, 
                    app_user, trainer, client, authorises, inscribed, exercise, 
                    routine, parameters_routine, contains, routine_structure, 
                    validate, assignment, session, request, adjustment_result, covers 
                RESTART IDENTITY CASCADE
            """)
        print("  [INFO] All tables truncated")
    finally:
        conn.close()

if __name__ == "__main__":
    print("Creating official test dataset...")
    print(f"Target database: {db_support.TEST_DB_NAME}")
    print(f"Host: {db_support.TEST_DB_HOST}:{db_support.TEST_DB_PORT}")
    print("-" * 60)
    
    try:
        # First truncate all tables for clean state
        print("  [INFO] Truncating existing data...")
        truncate_all_tables()
        
        # Re-apply catalog seeds (exercise_type)
        print("  [INFO] Re-applying catalog seeds...")
        conn = psycopg.connect(_patched_target_db_dsn(), autocommit=True)
        try:
            with conn.cursor() as cur:
                cur.execute("""
                    INSERT INTO exercise_type (name) VALUES 
                    ('fuerza'), ('cardio'), ('flexibilidad')
                    ON CONFLICT (name) DO NOTHING
                """)
            print("  [INFO] Exercise types seeded")
        finally:
            conn.close()
        
        result = create_official_dataset()
        print("-" * 60)
        print("SUCCESS: Official dataset created!")
        print()
        for key, value in result.items():
            print(f"  {key}: {value}")
        print()
        print("Minimum requirements check:")
        checks = [
            ("Sites", result.get("sites", 0) >= 3),
            ("Muscle Groups", result.get("muscle_groups", 0) >= 8),
            ("Programs", result.get("programs", 0) >= 4),
            ("Admins", result.get("admins", 0) >= 1),
            ("Trainers", result.get("trainers", 0) >= 6),
            ("Trainers with validate", result.get("trainers_with_validate", 0) >= 2),
            ("Clients", result.get("clients", 0) >= 60),
            ("Exercises", result.get("exercises", 0) >= 150),
            ("Routines", result.get("routines", 0) >= 40),
            ("Assignments", result.get("assignments", 0) >= 1),
            ("Sessions", result.get("sessions", 0) >= 800),
            ("Adjustment Requests", result.get("adjustment_requests", 0) >= 15),
        ]
        all_pass = True
        for name, passed in checks:
            status = "✓" if passed else "✗"
            print(f"  {status} {name}")
            if not passed:
                all_pass = False
        
        if all_pass:
            print("\n✓ All minimum requirements satisfied!")
            sys.exit(0)
        else:
            print("\n✗ Some minimum requirements NOT met!")
            sys.exit(1)
            
    except Exception as e:
        print(f"\nERROR: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)