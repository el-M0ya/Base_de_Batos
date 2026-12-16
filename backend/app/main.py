from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.adapters.presentation.api.routes.catalogs import router as catalogs_router
from app.adapters.presentation.api.routes.exercises import router as exercises_router
from app.adapters.routers._errors import install_error_handlers
from app.adapters.routers.adjustments import router as adjustments_router
from app.adapters.routers.adjustment_workflow import router as adjustment_workflow_router
from app.adapters.routers.assignments import router as assignments_router
from app.adapters.routers.auth import router as auth_router
from app.adapters.routers.authorisations import router as authorisations_router
from app.adapters.routers.enrolments import router as enrolments_router
from app.adapters.routers.exercises import (
    router as exercise_reclassification_router,
)
from app.adapters.routers.informational_reports import (
    router as informational_reports_router,
)
from app.adapters.routers.muscle_groups import router as muscle_groups_router
from app.adapters.routers.sites import router as sites_router
from app.adapters.routers.training_programs import router as training_programs_router
from app.adapters.routers.training_sessions import router as training_sessions_router
from app.adapters.dependencies import get_user_router
from app.adapters.routers.clients import router as clients_router
from app.adapters.routers.routine_consultation import router as routine_consultation_router
from app.adapters.routers.routine_replacements import router as routine_replacements_router
from app.adapters.routers.routine_consultation import router as routine_consultation_router
from app.adapters.routers.routine_reviews import router as routine_reviews_router
from app.adapters.routers.routines import router as routines_router
from app.infrastructure.persistence.connection import close_db_pool, init_db_pool


def create_app() -> FastAPI:
    """Create the configured FastAPI application."""

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        await init_db_pool()
        try:
            yield
        finally:
            await close_db_pool()

    application = FastAPI(
        title="Gym Management System API",
        description="Backend API construido con FastAPI siguiendo Clean Architecture",
        version="0.1.0",
        docs_url="/docs",
        redoc_url="/redoc",
        lifespan=lifespan,
    )
    # CORS: el frontend corre en otro origen (puerto 8080 por Docker,
    # 5173 en desarrollo local). Cuando allow_credentials=True, el origen no
    # puede ser "*", así que se listan explícitamente.
    application.add_middleware(
        CORSMiddleware,
        allow_origins=[
            "http://localhost:8080",
            "http://localhost:5173",
        ],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Install the uniform error contract (message / code / details).
    install_error_handlers(application)

    application.include_router(sites_router, prefix="/api/v1")
    application.include_router(assignments_router, prefix="/api/v1")
    application.include_router(auth_router, prefix="/api/v1")
    application.include_router(authorisations_router, prefix="/api/v1")
    application.include_router(adjustments_router, prefix="/api/v1")
    application.include_router(adjustment_workflow_router, prefix="/api/v1")
    application.include_router(enrolments_router, prefix="/api/v1")
    application.include_router(exercises_router, prefix="/api/v1")
    application.include_router(exercise_reclassification_router, prefix="/api/v1")
    application.include_router(informational_reports_router, prefix="/api/v1")
    application.include_router(catalogs_router, prefix="/api/v1")
    application.include_router(muscle_groups_router, prefix="/api/v1")
    application.include_router(training_programs_router, prefix="/api/v1")
    application.include_router(routine_consultation_router, prefix="/api/v1")
    application.include_router(get_user_router(), prefix="/api/v1")
    application.include_router(clients_router, prefix="/api/v1")
    application.include_router(routine_replacements_router, prefix="/api/v1")
    application.include_router(routine_consultation_router, prefix="/api/v1")
    application.include_router(routine_reviews_router, prefix="/api/v1")
    application.include_router(routines_router, prefix="/api/v1")
    application.include_router(training_sessions_router, prefix="/api/v1")

    @application.get("/health", tags=["Health Check"])
    async def health_check() -> dict[str, str]:
        return {
            "status": "ok",
            "message": "Gym Management Backend Service is running smoothly",
            "version": "0.1.0",
        }

    return application


app = create_app()
