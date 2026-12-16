"""Timelines: activities and stage changes merged, newest first."""

from datetime import date

from sqlalchemy import Connection, or_, select

from backend import db
from backend.repo import get_row
from backend.rules import changed_by_other, follow_up_state

a, s, c, d = db.activities, db.stage_changes, db.contacts, db.deals


def _ref(record_id, name) -> dict | None:
    return None if record_id is None else {"id": record_id, "name": name}


def activity_entries(conn: Connection, today: date, *where, limit: int | None = None) -> list[dict]:
    query = (
        select(a, c.c.name.label("contact_name"), d.c.name.label("deal_name"))
        .outerjoin(c, a.c.contact_id == c.c.id)
        .outerjoin(d, a.c.deal_id == d.c.id)
        .where(*where)
        .order_by(a.c.happened_at.desc(), a.c.id.desc())
        .limit(limit)
    )
    return [
        {
            "kind": "activity",
            "id": r["id"],
            "at": r["happened_at"],
            "type": r["type"],
            "description": r["description"],
            "follow_up_date": r["follow_up_date"],
            "done": r["done"],
            "follow_up_state": follow_up_state(r, today),
            "added_by": r["created_by_name"],
            "changed_by": changed_by_other(r),
            "contact": _ref(r["contact_id"], r["contact_name"]),
            "deal": _ref(r["deal_id"], r["deal_name"]),
        }
        for r in conn.execute(query).mappings()
    ]


def stage_entries(conn: Connection, *where, limit: int | None = None) -> list[dict]:
    query = (
        select(s, d.c.name.label("deal_name"))
        .join(d, s.c.deal_id == d.c.id)
        .where(*where)
        .order_by(s.c.changed_at.desc(), s.c.id.desc())
        .limit(limit)
    )
    return [
        {
            "kind": "stage_change",
            "id": r["id"],
            "at": r["changed_at"],
            "from_stage": r["from_stage"],
            "to_stage": r["to_stage"],
            "deal": _ref(r["deal_id"], r["deal_name"]),
        }
        for r in conn.execute(query).mappings()
    ]


def newest_first(entries: list[dict]) -> list[dict]:
    return sorted(entries, key=lambda e: (e["at"], e["kind"] == "stage_change", e["id"]), reverse=True)


def deal_timeline(conn: Connection, deal_id: int, today: date) -> list[dict]:
    """The deal's activities and stage changes."""
    get_row(conn, d, deal_id, "deal")
    return newest_first(
        activity_entries(conn, today, a.c.deal_id == deal_id) + stage_entries(conn, s.c.deal_id == deal_id)
    )


def contact_timeline(conn: Connection, contact_id: int, today: date) -> list[dict]:
    """The contact's own activities, plus everything on deals where they're the main contact."""
    get_row(conn, c, contact_id, "contact")
    their_deals = select(d.c.id).where(d.c.contact_id == contact_id)
    activities = activity_entries(conn, today, or_(a.c.contact_id == contact_id, a.c.deal_id.in_(their_deals)))
    return newest_first(activities + stage_entries(conn, s.c.deal_id.in_(their_deals)))


def recent(conn: Connection, today: date, limit: int = 10) -> list[dict]:
    """The newest entries across every record."""
    entries = activity_entries(conn, today, limit=limit) + stage_entries(conn, limit=limit)
    return newest_first(entries)[:limit]
