"""Authorization helpers shared by application use cases."""

from __future__ import annotations

from datetime import date

from app.application.dto.actor import ActorDTO
from app.application.exceptions import PermissionDenied
from app.domain.repositories.authorisation_repository import AuthorisationRepository


def require_admin(actor: ActorDTO, operation: str) -> None:
    """Raise ``PermissionDenied`` unless the actor has the administrator role."""
    if not actor.is_admin():
        raise PermissionDenied(
            f"only administrators can {operation}; "
            f"the actor has the role {actor.role.value}."
        )


async def require_program_access(
    actor: ActorDTO,
    id_workout_program: int,
    authorisations: AuthorisationRepository,
    *,
    on_date: date | None = None,
) -> None:
    """Allow administrators, or trainers with an active program authorization.

    A trainer has access when they hold an active ``can_generate`` or
    ``can_validate`` authorization for the program on ``on_date`` (defaults to
    today). This reads persisted authorisations so post-login changes are
    honoured.
    """
    if actor.is_admin():
        return
    if not actor.is_trainer():
        raise PermissionDenied(
            "only administrators or trainers authorized on the workout program "
            f"can perform this operation; the actor has the role {actor.role.value}."
        )

    reference = on_date or date.today()
    can_generate = await authorisations.allows(
        actor.id_user, id_workout_program, "generate", reference
    )
    if can_generate:
        return
    can_validate = await authorisations.allows(
        actor.id_user, id_workout_program, "validate", reference
    )
    if can_validate:
        return

    raise PermissionDenied(
        "the actor has no active can_generate or can_validate authorization for "
        f"the workout program {id_workout_program} on {reference.isoformat()}."
    )


async def list_authorized_program_ids(
    actor: ActorDTO,
    authorisations: AuthorisationRepository,
    *,
    on_date: date | None = None,
) -> set[int]:
    """Return active authorized program IDs for a trainer (empty for others)."""
    if not actor.is_trainer():
        return set()
    reference = on_date or date.today()
    rows = await authorisations.list(id_trainer=actor.id_user)
    return {
        row.id_workout_program
        for row in rows
        if row.is_active_on(reference) and (row.can_generate or row.can_validate)
    }


async def require_validation_authorisation(
    actor: ActorDTO,
    id_workout_program: int,
    on_date: date,
    authorisations: AuthorisationRepository,
) -> None:
    """Require an effective ``can_validate`` grant for a workout program.

    Only trainers can hold validation grants. The check reads the persisted
    ``authorises`` row instead of trusting a capability cached in the actor, so
    a grant created, revoked, or expired after login is honoured.
    """
    if not actor.is_trainer():
        raise PermissionDenied(
            "only trainers with an effective can_validate authorisation for the "
            "routine's program can perform this operation; "
            f"the actor has the role {actor.role.value}."
        )

    allowed = await authorisations.allows(
        actor.id_user,
        id_workout_program,
        "validate",
        on_date,
    )
    if not allowed:
        raise PermissionDenied(
            "the actor has no effective can_validate authorisation for the "
            f"workout program {id_workout_program} on {on_date.isoformat()}."
        )
