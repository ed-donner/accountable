"""Contact queries and writes."""

from datetime import date, datetime

from sqlalchemy import Connection, delete, func, insert, select, update

from backend import db
from backend.auth import CurrentUser
from backend.repo import added_by, changed_by, deals, get_row, require
from backend.rules import STATUSES
from backend.schemas import ContactIn

c, o, d, a = db.contacts, db.organizations, db.deals, db.activities


def list_contacts(conn: Connection, *where) -> list[dict]:
    """Contacts with their organization's name, by name."""
    query = select(c, o.c.name.label("organization_name")).outerjoin(o, c.c.organization_id == o.c.id)
    return [dict(r) for r in conn.execute(query.where(*where).order_by(c.c.name, c.c.id)).mappings()]


def status_counts(conn: Connection) -> dict[str, int]:
    """How many contacts there are in all, and at each status."""
    counts = dict(conn.execute(select(c.c.status, func.count()).group_by(c.c.status)).all())
    return {"all": sum(counts.values())} | {s: counts.get(s, 0) for s in STATUSES}


def get(conn: Connection, contact_id: int, today: date) -> dict:
    """One contact with their deals and the counts for the delete message."""
    get_row(conn, c, contact_id, "contact")
    contact = list_contacts(conn, c.c.id == contact_id)[0]
    contact["deals"] = deals.list_deals(conn, today, d.c.contact_id == contact_id)
    contact["deal_count"] = len(contact["deals"])
    contact["activity_count"] = conn.scalar(select(func.count()).where(a.c.contact_id == contact_id))
    return contact


def create(conn: Connection, data: ContactIn, today: date, now: datetime, user: CurrentUser) -> dict:
    require(conn, o, data.organization_id, "organization")
    values = data.model_dump() | added_by(user)
    contact_id = conn.execute(insert(c).values(**values, created_at=now).returning(c.c.id)).scalar_one()
    return get(conn, contact_id, today)


def update_contact(conn: Connection, contact_id: int, data: ContactIn, today: date, user: CurrentUser) -> dict:
    get_row(conn, c, contact_id, "contact")
    require(conn, o, data.organization_id, "organization")
    conn.execute(update(c).where(c.c.id == contact_id).values(**data.model_dump(), **changed_by(user)))
    return get(conn, contact_id, today)


def delete_contact(conn: Connection, contact_id: int) -> None:
    """Delete a contact and their own activities. Their deals are kept with no main contact."""
    get_row(conn, c, contact_id, "contact")
    conn.execute(delete(a).where(a.c.contact_id == contact_id))
    conn.execute(update(d).where(d.c.contact_id == contact_id).values(contact_id=None))
    conn.execute(delete(c).where(c.c.id == contact_id))
