"""Lectures partagées : chaque type d'enregistrement avec ses liens et ses nombres."""

from collections.abc import Iterable

from sqlalchemy import (
    ColumnElement,
    Connection,
    Row,
    Select,
    Table,
    case,
    false,
    func,
    or_,
    select,
)

from . import clock
from .errors import FieldError, NotFound
from .schema import activities, contacts, deals, organizations
from .stages import OPEN_STAGES, Stage

STAGE_ORDER = case({stage.value: stage.rank for stage in Stage}, value=deals.c.stage)


def link(row: Row, name: str) -> dict | None:
    """Le lien `name`, lu dans les colonnes `<name>_id` et `<name>_name`."""
    record_id = row._mapping[f"{name}_id"]
    return None if record_id is None else {"id": record_id, "name": row._mapping[f"{name}_name"]}


def _count(table: Table, column: ColumnElement, parent: Table):
    return select(func.count()).select_from(table).where(column == parent.c.id).scalar_subquery()


def list_organizations(conn: Connection, *where: ColumnElement[bool]) -> list[dict]:
    open_value = (
        select(func.coalesce(func.sum(deals.c.value_cents), 0))
        .where(deals.c.organization_id == organizations.c.id, deals.c.stage.in_(OPEN_STAGES))
        .scalar_subquery()
    )
    query = select(
        organizations,
        _count(contacts, contacts.c.organization_id, organizations).label("contact_count"),
        _count(deals, deals.c.organization_id, organizations).label("deal_count"),
        open_value.label("open_value_cents"),
    )
    return [dict(row._mapping) for row in conn.execute(query.where(*where).order_by(organizations.c.id))]


def list_contacts(conn: Connection, *where: ColumnElement[bool]) -> list[dict]:
    query = select(
        contacts,
        organizations.c.name.label("organization_name"),
        _count(deals, deals.c.contact_id, contacts).label("deal_count"),
        _count(activities, activities.c.contact_id, contacts).label("activity_count"),
    ).select_from(contacts.outerjoin(organizations))
    rows = conn.execute(query.where(*where).order_by(contacts.c.id))
    return [{**row._mapping, "organization": link(row, "organization")} for row in rows]


def list_deals(conn: Connection, *where: ColumnElement[bool]) -> list[dict]:
    query = select(
        deals,
        organizations.c.name.label("organization_name"),
        contacts.c.name.label("contact_name"),
        _count(activities, activities.c.deal_id, deals).label("activity_count"),
    ).select_from(
        deals.outerjoin(organizations, deals.c.organization_id == organizations.c.id).outerjoin(
            contacts, deals.c.contact_id == contacts.c.id
        )
    )
    today = clock.today()
    return [
        {
            **row._mapping,
            "organization": link(row, "organization"),
            "contact": link(row, "contact"),
            "is_overdue": Stage(row.stage).is_open and row.close_date is not None and row.close_date < today,
        }
        for row in conn.execute(query.where(*where).order_by(STAGE_ORDER, deals.c.position))
    ]


def select_activities() -> Select:
    return select(
        activities,
        contacts.c.name.label("contact_name"),
        deals.c.name.label("deal_name"),
    ).select_from(
        activities.outerjoin(contacts, activities.c.contact_id == contacts.c.id).outerjoin(
            deals, activities.c.deal_id == deals.c.id
        )
    )


def newest_first(query: Select) -> Select:
    return query.order_by(activities.c.occurred_at.desc(), activities.c.id.desc())


def fetch_activities(conn: Connection, query: Select) -> list[dict]:
    today = clock.today()
    return [
        {
            **row._mapping,
            "contact": link(row, "contact"),
            "deal": link(row, "deal"),
            "is_overdue": row.follow_up_date is not None and not row.done and row.follow_up_date < today,
        }
        for row in conn.execute(query)
    ]


def timeline(conn: Connection, *, contact_id: int | None = None, deal_ids: Iterable[int] = ()) -> list[dict]:
    """Les activités d'un contact et de plusieurs affaires, réunies de la plus récente à la plus ancienne."""
    of_contact = activities.c.contact_id == contact_id if contact_id is not None else false()
    query = select_activities().where(or_(of_contact, activities.c.deal_id.in_(list(deal_ids))))
    return fetch_activities(conn, newest_first(query))


def only(records: list[dict]) -> dict:
    if not records:
        raise NotFound()
    return records[0]


def check_link(conn: Connection, values: dict, field: str, table: Table) -> None:
    """Refuse un lien vers un enregistrement supprimé entre-temps, par exemple dans un autre onglet."""
    record_id = values.get(field)
    if record_id is not None and conn.scalar(select(table.c.id).where(table.c.id == record_id)) is None:
        messages = {
            "organization_id": "Cette organisation n'existe plus.",
            "contact_id": "Ce contact n'existe plus.",
            "deal_id": "Cette affaire n'existe plus.",
        }
        raise FieldError(field, messages[field])


def insert_record(conn: Connection, table: Table, values: dict) -> int:
    """Ajoute un enregistrement et renvoie son identifiant."""
    return conn.execute(table.insert().values(values).returning(table.c.id)).scalar_one()


def update_record(conn: Connection, table: Table, record_id: int, values: dict) -> None:
    if values:
        found = conn.execute(table.update().where(table.c.id == record_id).values(values)).rowcount
    else:
        found = conn.scalar(select(table.c.id).where(table.c.id == record_id))
    if not found:
        raise NotFound()


def delete_record(conn: Connection, table: Table, record_id: int) -> None:
    if not conn.execute(table.delete().where(table.c.id == record_id)).rowcount:
        raise NotFound()
