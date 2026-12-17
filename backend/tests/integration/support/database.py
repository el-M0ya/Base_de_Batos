"""Test database support for integration tests.

Creates a dedicated PostgreSQL test database (name must end in ``_test``),
applies every schema script from ``backend/database/scripts/`` in order from
Python (no ``psql`` dependency), and wipes all data between tests so each test
starts from a clean slate.

Destructive cleanup is blocked unless the database name ends in ``_test``.
"""

from __future__ import annotations

import asyncio
from pathlib import Path
from typing import Optional

import psycopg
from pydantic import AliasChoices, Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict
from psycopg.conninfo import make_conninfo
from psycopg.rows import dict_row
from psycopg_pool import AsyncConnectionPool


from app.infrastructure.persistence import connection as db_connection

REPO_ROOT = Path(__file__).resolve().parents[4]
SCRIPTS_DIR = REPO_ROOT / "backend" / "database" / "scripts"


class TestDatabaseSettings(BaseSettings):
    """PostgreSQL connection settings dedicated to integration tests."""

    model_config = SettingsConfigDict(
        env_file=(".env", "../.env"),
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    name: str = Field(default="basedebatos_test", validation_alias=AliasChoices("TEST_POSTGRES_DB", "TEST_DB_NAME"))
    user: str = Field(default="basedebatos", validation_alias=AliasChoices("TEST_POSTGRES_USER", "TEST_DB_USER"))
    password: SecretStr = Field(
        default=SecretStr("basedebatos"),
        validation_alias=AliasChoices("TEST_POSTGRES_PASSWORD", "TEST_DB_PASSWORD"),
    )
    host: str = Field(default="localhost", validation_alias=AliasChoices("TEST_POSTGRES_HOST", "TEST_DB_HOST"))
    port: int = Field(default=5432, ge=1, le=65535, validation_alias=AliasChoices("TEST_POSTGRES_PORT", "TEST_DB_PORT"))


_settings = TestDatabaseSettings()
TEST_DB_NAME = _settings.name


TEST_DB_USER = _settings.user
TEST_DB_PASSWORD = _settings.password.get_secret_value()
TEST_DB_HOST = _settings.host
TEST_DB_PORT = _settings.port

# Scripts must be applied in this numeric order.
SCRIPT_FILES = [
    "001_identity_and_sites.sql",
    "002_catalogs_and_programs.sql",
    "003_exercises_authorisations_enrolments.sql",
    "004_routines_and_structure.sql",
    "005_validation_assignments_sessions_adjustments.sql",
    "006_integrity_constraints.sql",
    "007_consistency_triggers.sql",
    "008_catalog_seeds.sql",
    "010_add_user_is_active.sql",
    "011_routine_parameters_full_generation.sql",
    "012_routine_replacement.sql",
    "013_assignment_indexes.sql",
    "014_training_session_integrity.sql",
    "015_remove_exercise_intensity.sql",
    "015_routine_name.sql",
    "016_exercise_identity_uniqueness.sql",
    "018_routine_lineage_adjustments.sql",
    "019_routine_integrity.sql",
]

_pool: Optional[AsyncConnectionPool] = None
# Event loop that opened ``_pool``. Tests call ``asyncio.run`` once per step, so
# a pool can outlive its loop; such a pool is discarded, never awaited.
_pool_loop: Optional[asyncio.AbstractEventLoop] = None


def _test_db_dsn() -> str:
    return make_conninfo(
        host=_settings.host,
        port=_settings.port,
        dbname="postgres",
        user=_settings.user,
        password=_settings.password.get_secret_value(),
    )


def _target_db_dsn() -> str:
    return make_conninfo(
        host=_settings.host,
        port=_settings.port,
        dbname=TEST_DB_NAME,
        user=_settings.user,
        password=_settings.password.get_secret_value(),
    )


def connect_test_database(*, autocommit: bool = True):
    """Open a synchronous connection to the configured test database."""
    _guard_test_database_name(TEST_DB_NAME)
    return psycopg.connect(_target_db_dsn(), autocommit=autocommit)


def _guard_test_database_name(name: str) -> None:
    """Refuse to operate on a database whose name does not end in ``_test``."""
    if not name.endswith("_test"):
        raise ValueError(
            f"Test database name must end in '_test', got {name!r}. "
            "Destructive cleanup is only allowed on test databases."
        )


async def create_test_database() -> None:
    """Create the dedicated test database if it does not exist yet."""
    _guard_test_database_name(TEST_DB_NAME)
    conn = psycopg.connect(_test_db_dsn(), autocommit=True)
    try:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT 1 FROM pg_database WHERE datname = %s",
                (TEST_DB_NAME,),
            )
            if cur.fetchone() is None:
                cur.execute(psycopg.sql.SQL("CREATE DATABASE {}").format(psycopg.sql.Identifier(TEST_DB_NAME)))
    finally:
        conn.close()


async def drop_test_database() -> None:
    """Drop the test database. Only allowed when the name ends in ``_test``."""
    _guard_test_database_name(TEST_DB_NAME)
    await close_test_pool()
    # Terminate other connections to the test database before dropping it.
    admin = psycopg.connect(_test_db_dsn(), autocommit=True)
    try:
        with admin.cursor() as cur:
            cur.execute(
                """
                SELECT pg_terminate_backend(pid)
                FROM pg_stat_activity
                WHERE datname = %s AND pid <> pg_backend_pid()
                """,
                (TEST_DB_NAME,),
            )
            cur.execute(psycopg.sql.SQL("DROP DATABASE IF EXISTS {}").format(psycopg.sql.Identifier(TEST_DB_NAME)))
    finally:
        admin.close()


async def apply_schema_scripts() -> None:
    """Apply every schema script in order to an empty test database.

    The ``public`` schema is recreated first, so the scripts also apply to a
    database that already holds them (CI prepares one before the tests run).
    """
    _guard_test_database_name(TEST_DB_NAME)
    conn = psycopg.connect(_target_db_dsn(), autocommit=True)
    try:
        with conn.cursor() as cur:
            cur.execute("DROP SCHEMA IF EXISTS public CASCADE")
            cur.execute("CREATE SCHEMA public")
            for script_name in SCRIPT_FILES:
                script_path = SCRIPTS_DIR / script_name
                if not script_path.exists():
                    raise FileNotFoundError(
                        f"Schema script not found: {script_path}"
                    )
                sql = script_path.read_text(encoding="utf-8")
                cur.execute(sql)
    finally:
        conn.close()


async def init_test_pool() -> AsyncConnectionPool:
    """Initialize and return the application pool pointing at the test DB."""
    global _pool, _pool_loop
    if _pool is not None and not _pool.closed and _pool_loop is asyncio.get_running_loop():
        return _pool
    _forget_pool()

    # Override the database name to point at the test database.
    _pool = AsyncConnectionPool(
        conninfo=_target_db_dsn(),
        min_size=1,
        max_size=5,
        timeout=30,
        open=False,
        kwargs={"row_factory": dict_row},
        name="basedebatos-test-pool",
    )
    db_connection._pool = _pool
    _pool_loop = asyncio.get_running_loop()
    await _pool.open(wait=True, timeout=30)
    return _pool


async def close_test_pool() -> None:
    """Close the test pool if it is open."""
    if _pool is not None and _pool_loop is asyncio.get_running_loop():
        await _pool.close()
    _forget_pool()


def _forget_pool() -> None:
    """Drop the pool reference; its connections end when the database is dropped."""
    global _pool, _pool_loop
    if _pool is not None and db_connection._pool is _pool:
        db_connection._pool = None
    _pool = None
    _pool_loop = None


async def get_test_pool() -> AsyncConnectionPool:
    """Return the open test pool or initialize it."""
    return await init_test_pool()


async def clean_all_tables() -> None:
    """Delete all rows from every application table, respecting FK order.

    Safe to call between tests. Uses TRUNCATE ... CASCADE so ordering does not
    matter.
    """
    _guard_test_database_name(TEST_DB_NAME)
    pool = await get_test_pool()
    async with pool.connection() as conn:
        async with conn.transaction():
            await conn.execute(
                "TRUNCATE TABLE adjustment_result, request, session, assignment, "
                "validate, contains, routine_structure, routine, parameters_routine, "
                "inscribed, authorises, exercise, client, trainer, app_user, "
                "muscle_group, workout_program, site, covers "
                "RESTART IDENTITY CASCADE"
            )
