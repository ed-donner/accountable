"""Activity writes."""

from datetime import datetime

from sqlalchemy import Connection, delete, insert, update

from backend import db
from backend.auth import CurrentUser
from backend.errors import RuleError
from backend.repo import added_by, changed_by, get_row, require
from backend.schemas import ActivityIn, ActivityUpdate

a = db.activities


def get(conn: Connection, activity_id: int) -> dict:
    return get_row(conn, a, activity_id, "activity")


def create(conn: Connection, data: ActivityIn, now: datetime, user: CurrentUser) -> dict:
    """Log an activity on exactly one contact or one deal."""
    if (data.contact_id is None) == (data.deal_id is None):
        raise RuleError("An activity belongs to one contact or one deal.", code="activity_one_parent")
    require(conn, db.contacts, data.contact_id, "contact")
    require(conn, db.deals, data.deal_id, "deal")
    values = data.model_dump() | added_by(user)
    values["happened_at"] = data.happened_at or now
    values["done"] = data.done and data.follow_up_date is not None
    activity_id = conn.execute(insert(a).values(**values).returning(a.c.id)).scalar_one()
    return get(conn, activity_id)


def update_activity(conn: Connection, activity_id: int, data: ActivityUpdate, user: CurrentUser) -> dict:
    """Change the fields that were sent. Done needs a follow-up date, so without one it's cleared."""
    old = get(conn, activity_id)
    sent = data.model_dump(exclude_unset=True)
    values = {k: v for k, v in sent.items() if v is not None or k == "follow_up_date"}
    if values.get("follow_up_date", old["follow_up_date"]) is None:
        values["done"] = False
    conn.execute(update(a).where(a.c.id == activity_id).values(**values, **changed_by(user)))
    return get(conn, activity_id)


def delete_activity(conn: Connection, activity_id: int) -> None:
    get(conn, activity_id)
    conn.execute(delete(a).where(a.c.id == activity_id))
