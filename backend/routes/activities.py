from fastapi import APIRouter

from backend.deps import Conn, Now
from backend.repo import activities as repo
from backend.schemas import ActivityIn, ActivityOut, ActivityUpdate

router = APIRouter(prefix="/api/activities", tags=["activities"])


@router.post("", status_code=201)
def create_activity(data: ActivityIn, conn: Conn, now: Now) -> ActivityOut:
    return ActivityOut.model_validate(repo.create(conn, data, now))


@router.put("/{activity_id}")
def update_activity(activity_id: int, data: ActivityUpdate, conn: Conn) -> ActivityOut:
    return ActivityOut.model_validate(repo.update_activity(conn, activity_id, data))


@router.delete("/{activity_id}", status_code=204)
def delete_activity(activity_id: int, conn: Conn) -> None:
    repo.delete_activity(conn, activity_id)
