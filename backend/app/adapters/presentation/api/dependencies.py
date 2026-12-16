"""FastAPI dependencies for the exercise API."""

from __future__ import annotations

from collections.abc import AsyncIterator

from app.infrastructure.dependencies import (
    ExerciseDependencies,
    build_exercise_dependencies,
)


async def get_exercise_dependencies() -> AsyncIterator[ExerciseDependencies]:
    """Build dependencies and keep one transaction open for the request."""
    dependencies = build_exercise_dependencies()
    async with dependencies.transaction:
        yield dependencies
