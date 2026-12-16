"""Use case: list active client accounts for assignment/enrolment screens."""

from __future__ import annotations

from dataclasses import dataclass

from app.application.dto.actor import ActorDTO
from app.application.exceptions import PermissionDenied
from app.domain.repositories.enrolment_repository import EnrolmentRepository
from app.domain.repositories.user_repository import UserRepository
from app.domain.value_objects.user_role import UserRole


@dataclass(frozen=True)
class ClientListItemDTO:
    id_user: int
    name: str
    email: str


class ListClientsUseCase:
    def __init__(self, users: UserRepository, enrolments: EnrolmentRepository) -> None:
        self._users = users
        self._enrolments = enrolments

    async def execute(self, *, actor: ActorDTO, id_workout_program: int | None = None) -> list[ClientListItemDTO]:
        if not actor.is_admin() and not actor.is_trainer():
            raise PermissionDenied("only administrators or trainers can list clients")
        users = await self._users.list_users()
        clients = [u for u in users if u.role is UserRole.CLIENT and u.active and u.id_user is not None]
        if id_workout_program is not None:
            enrolled = await self._enrolments.list(id_workout_program=id_workout_program)
            allowed = {e.id_client for e in enrolled}
            clients = [u for u in clients if u.id_user in allowed]
        clients.sort(key=lambda u: (u.name.casefold(), u.id_user or 0))
        return [ClientListItemDTO(id_user=u.id_user, name=u.name, email=u.email) for u in clients if u.id_user is not None]
