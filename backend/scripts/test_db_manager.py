"""Synchronous Test Database Manager for E10-02.

Provides a synchronous interface to the test database management functions
from ``backend.tests.integration.support.database``. Used by the reproducible
test data loader script to create, initialize, and validate the test database.

This module wraps the async functions from ``database.py`` in synchronous
calls for use in scripts and CLI tools.
"""

from __future__ import annotations

import asyncio
import os
import sys
from pathlib import Path

import psycopg

# Ensure the repository root is in the path for imports
REPO_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO_ROOT))

from backend.tests.integration.support.database import (
    _guard_test_database_name,
    _target_db_dsn,
    _test_db_dsn,
    apply_schema_scripts,
    clean_all_tables,
    create_test_database,
    drop_test_database,
    TEST_DB_NAME,
    TEST_DB_HOST,
    TEST_DB_PORT,
    TEST_DB_USER,
    TEST_DB_PASSWORD,
)


def _run_async(coro):
    """Run an async coroutine synchronously."""
    return asyncio.run(coro)


def guard_test_database_name(name: str = TEST_DB_NAME) -> None:
    """Refuse to operate on a database whose name does not end in ``_test``."""
    _guard_test_database_name(name)


def get_test_db_dsn() -> str:
    """Get DSN for connecting to the postgres admin database."""
    return _test_db_dsn()


def get_target_db_dsn() -> str:
    """Get DSN for connecting to the test database."""
    return _target_db_dsn()


def create_test_db() -> None:
    """Create the test database if it doesn't exist."""
    _run_async(create_test_database())


def drop_test_db() -> None:
    """Drop the test database (only if name ends in _test)."""
    _run_async(drop_test_database())


def apply_schema() -> None:
    """Apply all schema scripts in order to the test database."""
    _run_async(apply_schema_scripts())


def clean_tables() -> None:
    """Truncate all application tables in the test database."""
    _run_async(clean_all_tables())


def reset_test_database() -> None:
    """Full reset: drop, create, apply schema.

    Useful for ensuring a completely clean state before loading test data.
    """
    print(f"  [INFO] Resetting test database '{TEST_DB_NAME}'...")
    drop_test_db()
    create_test_db()
    apply_schema()
    print("  [INFO] Schema applied successfully")


def get_connection(autocommit: bool = True) -> psycopg.Connection:
    """Get a synchronous connection to the test database."""
    dsn = _target_db_dsn()
    # Allow override via environment variables
    host = os.environ.get("TEST_DB_HOST", "localhost")
    port = os.environ.get("TEST_DB_PORT", "5432")
    user = os.environ.get("TEST_DB_USER", "basedebatos")
    password = os.environ.get("TEST_DB_PASSWORD", "basedebatos")
    dbname = os.environ.get("TEST_DB_NAME", TEST_DB_NAME)
    
    dsn = f"host={host} port={port} dbname={dbname} user={user} password={password}"
    return psycopg.connect(dsn, autocommit=autocommit)


def validate_test_database() -> dict:
    """Validate the test database has the expected structure and data.

    Returns a dictionary with validation results.
    """
    results = {
        "schema_valid": False,
        "tables_exist": [],
        "tables_missing": [],
        "row_counts": {},
        "foreign_keys_valid": False,
        "triggers_exist": False,
        "errors": [],
    }
    
    expected_tables = [
        "site", "muscle_group", "workout_program", "exercise_type",
        "covers", "app_user", "trainer", "client", "exercise",
        "authorises", "inscribed", "routine", "parameters_routine",
        "contains", "routine_structure", "validate", "assignment",
        "session", "request", "adjustment_result", "covers",
    ]
    
    try:
        conn = get_connection()
        try:
            with conn.cursor() as cur:
                # Check tables exist
                cur.execute("""
                    SELECT table_name FROM information_schema.tables 
                    WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
                """)
                existing_tables = {row[0] for row in cur.fetchall()}
                
                for table in expected_tables:
                    if table in existing_tables:
                        results["tables_exist"].append(table)
                        # Get row count
                        cur.execute(f"SELECT COUNT(*) FROM {table}")
                        results["row_counts"][table] = cur.fetchone()[0]
                    else:
                        results["tables_missing"].append(table)
                
                results["schema_valid"] = len(results["tables_missing"]) == 0
                
                # Check foreign keys
                cur.execute("""
                    SELECT COUNT(*) FROM information_schema.table_constraints 
                    WHERE constraint_type = 'FOREIGN KEY'
                """)
                fk_count = cur.fetchone()[0]
                results["foreign_keys_valid"] = fk_count > 0
                
                # Check triggers
                cur.execute("""
                    SELECT COUNT(*) FROM information_schema.triggers 
                    WHERE trigger_schema = 'public'
                """)
                trigger_count = cur.fetchone()[0]
                results["triggers_exist"] = trigger_count > 0
                
        finally:
            conn.close()
            
    except Exception as e:
        results["errors"].append(str(e))
    
    return results


def ensure_test_database_ready() -> None:
    """Ensure the test database exists and has the schema applied.

    If the database doesn't exist, creates it and applies schema.
    If it exists but is empty, applies schema.
    """
    guard_test_database_name()
    
    conn = psycopg.connect(_test_db_dsn(), autocommit=True)
    try:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT 1 FROM pg_database WHERE datname = %s",
                (TEST_DB_NAME,),
            )
            exists = cur.fetchone() is not None
    finally:
        conn.close()
    
    if not exists:
        print(f"  [INFO] Test database '{TEST_DB_NAME}' does not exist, creating...")
        create_test_db()
        apply_schema()
    else:
        print(f"  [INFO] Test database '{TEST_DB_NAME}' exists, checking schema...")
        # Check if tables exist
        validation = validate_test_database()
        if not validation["schema_valid"] or not validation["tables_exist"]:
            print("  [INFO] Schema incomplete, re-applying...")
            apply_schema()
        else:
            print("  [INFO] Schema already applied")