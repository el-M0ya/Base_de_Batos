#!/usr/bin/env python3
"""Reproducible Test Data Loader for E10-02.

This script prepares the test database and loads the official test dataset
defined in ``backend.tests.testdata.dataset``. It ensures:

1. The target database name ends in ``_test`` (safety guard)
2. The database is created and schema is applied (scripts 001-014)
3. The official dataset is loaded deterministically
4. Post-load validation verifies counts, integrity, and triggers
5. Repeated executions produce identical results

Usage:
    python scripts/load_test_data.py [--reset] [--validate-only]

Environment variables (optional, override defaults):
    TEST_DB_HOST     Default: localhost
    TEST_DB_PORT     Default: 5432
    TEST_DB_NAME     Default: basedebatos_test
    TEST_DB_USER     Default: basedebatos
    TEST_DB_PASSWORD Default: basedebatos

Exit codes:
    0  Success
    1  Validation failed or error
    2  Safety guard triggered (database name doesn't end in _test)
"""

from __future__ import annotations

import argparse
import os
import sys
from pathlib import Path

# Ensure repository root is in path
REPO_ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO_ROOT))

from backend.scripts.test_db_manager import (
    ensure_test_database_ready,
    guard_test_database_name,
    validate_test_database,
    TEST_DB_NAME,
    get_connection,
)
from backend.tests.testdata.dataset import create_official_dataset


def load_official_dataset() -> dict:
    """Load the official test dataset using the dataset module.

    Returns the result dictionary with counts.
    """
    print("  [INFO] Loading official test dataset...")
    result = create_official_dataset()
    print("  [INFO] Dataset loaded successfully")
    return result


def validate_load(result: dict) -> bool:
    """Validate the loaded data matches expected minimums.

    Args:
        result: Dictionary returned by create_official_dataset()

    Returns:
        True if all validations pass, False otherwise
    """
    print("  [INFO] Validating loaded data...")
    
    # Expected minimums from E10-01
    minimums = {
        "sites": 3,
        "muscle_groups": 8,
        "admins": 1,
        "trainers": 6,
        "trainers_with_validate": 2,
        "clients": 60,
        "programs": 4,
        "exercises": 150,
        "routines": 40,
        "assignments": 1,
        "sessions": 800,
        "adjustment_requests": 15,
    }
    
    all_pass = True
    print("  Minimum requirements check:")
    for key, minimum in minimums.items():
        actual = result.get(key, 0)
        passed = actual >= minimum
        status = "✓" if passed else "✗"
        print(f"  {status} {key}: {actual} (minimum: {minimum})")
        if not passed:
            all_pass = False
    
    if not all_pass:
        print("  [ERROR] Some minimum requirements NOT met!")
        return False
    
    # Additional database-level validation
    print("  [INFO] Running database integrity validation...")
    validation = validate_test_database()
    
    if validation["errors"]:
        for err in validation["errors"]:
            print(f"  [ERROR] {err}")
        all_pass = False
    
    if not validation["schema_valid"]:
        print(f"  [ERROR] Schema validation failed. Missing tables: {validation['tables_missing']}")
        all_pass = False
    else:
        print("  ✓ Schema valid (all expected tables present)")
    
    if not validation["foreign_keys_valid"]:
        print("  [ERROR] Foreign key constraints not found")
        all_pass = False
    else:
        print("  ✓ Foreign key constraints present")
    
    if not validation["triggers_exist"]:
        print("  [WARNING] No triggers found (expected: role/specialization, state/validation, adjustment/trainer)")
    else:
        print("  ✓ Triggers present")
    
    # Check specific trigger functions exist
    try:
        conn = get_connection()
        try:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT proname FROM pg_proc 
                    WHERE proname IN (
                        'check_trainer_user_role',
                        'check_client_user_role',
                        'sync_routine_status_from_validate',
                        'verify_adjustment_trainer',
                        'enforce_session_not_before_assignment'
                    )
                """)
                triggers = {row[0] for row in cur.fetchall()}
                expected_triggers = {
                    'check_trainer_user_role',
                    'check_client_user_role',
                    'sync_routine_status_from_validate',
                    'verify_adjustment_trainer',
                    'enforce_session_not_before_assignment'
                }
                missing = expected_triggers - triggers
                if missing:
                    print(f"  [WARNING] Missing trigger functions: {missing}")
                else:
                    print("  ✓ All expected trigger functions present")
        finally:
            conn.close()
    except Exception as e:
        print(f"  [WARNING] Could not verify trigger functions: {e}")
    
    return all_pass


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Reproducible Test Data Loader (E10-02)",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  # Full load with reset
  python scripts/load_test_data.py --reset
  
  # Load without reset (assumes DB exists with schema)
  python scripts/load_test_data.py
  
  # Only validate existing data
  python scripts/load_test_data.py --validate-only
  
  # Override database connection
  TEST_DB_HOST=db.example.com python scripts/load_test_data.py
        """
    )
    parser.add_argument(
        "--reset",
        action="store_true",
        help="Drop and recreate the test database before loading",
    )
    parser.add_argument(
        "--validate-only",
        action="store_true",
        help="Only run validation on existing data, don't load",
    )
    parser.add_argument(
        "--db-name",
        default=os.environ.get("TEST_DB_NAME", "basedebatos_test"),
        help="Test database name (must end in _test)",
    )
    
    args = parser.parse_args()
    
    # Safety guard: database name must end in _test
    if not args.db_name.endswith("_test"):
        print(f"[ERROR] Test database name must end in '_test', got '{args.db_name}'")
        print("This is a safety measure to prevent accidental data loss on production databases.")
        return 2
    
    # Override environment variable if provided
    if args.db_name:
        os.environ["TEST_DB_NAME"] = args.db_name
    
    print("=" * 60)
    print("Reproducible Test Data Loader (E10-02)")
    print("=" * 60)
    print(f"Target database: {args.db_name}")
    print(f"Host: {os.environ.get('TEST_DB_HOST', 'localhost')}:{os.environ.get('TEST_DB_PORT', '5432')}")
    print("-" * 60)
    
    try:
        # Ensure database is ready
        if args.reset:
            from backend.scripts.test_db_manager import reset_test_database
            print("  [INFO] Resetting test database...")
            reset_test_database()
        else:
            from backend.scripts.test_db_manager import ensure_test_database_ready
            ensure_test_database_ready()
        
        if args.validate_only:
            print("  [INFO] Running validation only...")
            # Get current counts from database
            conn = get_connection()
            try:
                with conn.cursor() as cur:
                    tables = [
                        "site", "muscle_group", "workout_program", "app_user",
                        "trainer", "client", "exercise", "routine",
                        "assignment", "session", "request"
                    ]
                    result = {}
                    for table in tables:
                        cur.execute(f"SELECT COUNT(*) FROM {table}")
                        count = cur.fetchone()[0]
                        # Map table names to expected keys
                        key_map = {
                            "site": "sites",
                            "muscle_group": "muscle_groups",
                            "workout_program": "programs",
                            "app_user": "admins",  # not accurate but for validation
                            "trainer": "trainers",
                            "client": "clients",
                            "exercise": "exercises",
                            "routine": "routines",
                            "assignment": "assignments",
                            "session": "sessions",
                            "request": "adjustment_requests",
                        }
                        key = key_map.get(table, table)
                        result[key] = count
            finally:
                conn.close()
            
            if validate_load(result):
                print("\n✓ Validation passed!")
                return 0
            else:
                print("\n✗ Validation failed!")
                return 1
        
        # Load the official dataset
        result = load_official_dataset()
        
        # Validate the load
        if validate_load(result):
            print("-" * 60)
            print("✓ All validations passed! Dataset loaded successfully.")
            print("=" * 60)
            return 0
        else:
            print("-" * 60)
            print("✗ Validation failed!")
            print("=" * 60)
            return 1
            
    except Exception as e:
        print(f"\n[ERROR] {e}")
        import traceback
        traceback.print_exc()
        return 1


if __name__ == "__main__":
    sys.exit(main())