"""Organization queries and writes."""

from datetime import date, datetime

from sqlalchemy import Connection, delete, func, insert, select, update

from backend import db
from backend.auth import CurrentUser
from backend.errors import ConflictError
from backend.repo import added_by, changed_by, contacts, deals, get_row, plural
from backend.rules import OPEN_STAGES
from backend.schemas import OrganizationIn

o, c, d = db.organizations, db.contacts, db.deals


def _count(table, *where):
    return select(func.count()).select_from(table).where(*where).scalar_subquery()


def _select():
    is_open = d.c.stage.in_(OPEN_STAGES)
    open_value = select(func.coalesce(func.sum(d.c.value), 0)).where(d.c.organization_id == o.c.id, is_open)
    return select(
        o,
        _count(c, c.c.organization_id == o.c.id).label("contact_count"),
        _count(d, d.c.organization_id == o.c.id).label("deal_count"),
        _count(d, d.c.organization_id == o.c.id, is_open).label("open_deal_count"),
        open_value.scalar_subquery().label("open_value"),
    )


def list_organizations(conn: Connection) -> list[dict]:
    """Organizations with contact and open deal counts and open value, by name."""
    return [dict(r) for r in conn.execute(_select().order_by(o.c.name)).mappings()]


def get(conn: Connection, org_id: int, today: date) -> dict:
    """One organization with its contacts and deals."""
    get_row(conn, o, org_id, "organization")
    org = dict(conn.execute(_select().where(o.c.id == org_id)).mappings().one())
    org["contacts"] = contacts.list_contacts(conn, c.c.organization_id == org_id)
    org["deals"] = deals.list_deals(conn, today, d.c.organization_id == org_id)
    return org


def create(conn: Connection, data: OrganizationIn, today: date, now: datetime, user: CurrentUser) -> dict:
    values = data.model_dump() | added_by(user)
    org_id = conn.execute(insert(o).values(**values, created_at=now).returning(o.c.id)).scalar_one()
    return get(conn, org_id, today)


def update_organization(conn: Connection, org_id: int, data: OrganizationIn, today: date, user: CurrentUser) -> dict:
    get_row(conn, o, org_id, "organization")
    conn.execute(update(o).where(o.c.id == org_id).values(**data.model_dump(), **changed_by(user)))
    return get(conn, org_id, today)


def delete_organization(conn: Connection, org_id: int) -> None:
    """Refuse while it has deals; otherwise keep its contacts with no organization."""
    name = get_row(conn, o, org_id, "organization")["name"]
    deal_count = conn.scalar(select(func.count()).where(d.c.organization_id == org_id))
    if deal_count:
        raise ConflictError(
            f"{name} has {plural(deal_count, 'deal')}. Move or delete them before deleting {name}.",
            code="organization_has_deals",
            values={"name": name, "count": deal_count},
        )
    conn.execute(update(c).where(c.c.organization_id == org_id).values(organization_id=None))
    conn.execute(delete(o).where(o.c.id == org_id))
