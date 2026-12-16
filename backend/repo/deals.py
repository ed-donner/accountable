"""Deal queries and writes, including the stage-change rules and pipeline moves."""

from datetime import date, datetime, timedelta

from sqlalchemy import Connection, delete, func, insert, select, update

from backend import db
from backend.auth import CurrentUser
from backend.repo import added_by, changed_by, get_row, require
from backend.rules import DEFAULT_PROBABILITY, days_late, is_late, stage_change_effects
from backend.schemas import DealIn

d, org, c = db.deals, db.organizations, db.contacts

NEW_DEAL_CLOSE_DAYS = 30


def _select():
    return (
        select(d, org.c.name.label("organization_name"), c.c.name.label("contact_name"))
        .join(org, d.c.organization_id == org.c.id)
        .outerjoin(c, d.c.contact_id == c.c.id)
    )


def _with_figures(row, today: date) -> dict:
    deal = dict(row)
    deal["expected_revenue"] = deal["value"] * deal["probability"] / 100
    deal["late"] = is_late(deal, today)
    deal["days_late"] = days_late(deal, today)
    return deal


def list_deals(conn: Connection, today: date, *where) -> list[dict]:
    """Deals with names, expected revenue and the late flag, by close date."""
    rows = conn.execute(_select().where(*where).order_by(d.c.close_date, d.c.id)).mappings()
    return [_with_figures(r, today) for r in rows]


def get(conn: Connection, deal_id: int, today: date) -> dict:
    get_row(conn, d, deal_id, "deal")
    deal = list_deals(conn, today, d.c.id == deal_id)[0]
    deal["activity_count"] = conn.scalar(select(func.count()).where(db.activities.c.deal_id == deal_id))
    return deal


def _column_ids(conn: Connection, stage: str, exclude: int) -> list[int]:
    query = select(d.c.id).where(d.c.stage == stage, d.c.id != exclude).order_by(d.c.position, d.c.id)
    return list(conn.scalars(query))


def _renumber(conn: Connection, ids: list[int]) -> None:
    for position, deal_id in enumerate(ids):
        conn.execute(update(d).where(d.c.id == deal_id).values(position=position))


def _put_on_top(conn: Connection, deal_id: int, stage: str) -> None:
    _renumber(conn, [deal_id, *_column_ids(conn, stage, deal_id)])


def change_stage(
    conn: Connection, deal_id: int, old_stage: str, new_stage: str, today: date, now: datetime, user: CurrentUser
) -> None:
    """Record a stage change and apply its effects: probability, close date, customer status."""
    effects = stage_change_effects(old_stage, new_stage, today)
    if not effects:
        return
    conn.execute(
        insert(db.stage_changes).values(deal_id=deal_id, from_stage=old_stage, to_stage=new_stage, changed_at=now)
    )
    values = {"stage": new_stage, "probability": effects["probability"]}
    if "close_date" in effects:
        values["close_date"] = effects["close_date"]
    conn.execute(update(d).where(d.c.id == deal_id).values(**values))
    contact_id = conn.scalar(select(d.c.contact_id).where(d.c.id == deal_id))
    if effects["make_customer"] and contact_id is not None:
        not_yet_customer = update(c).where(c.c.id == contact_id, c.c.status != "customer")
        conn.execute(not_yet_customer.values(status="customer", **changed_by(user)))


def _check_links(conn: Connection, data: DealIn) -> None:
    require(conn, org, data.organization_id, "organization")
    require(conn, c, data.contact_id, "contact")


def create(conn: Connection, data: DealIn, today: date, now: datetime, user: CurrentUser) -> dict:
    """A new deal, at the top of its column. A deal created straight into a stage records no stage change."""
    _check_links(conn, data)
    values = data.model_dump() | added_by(user)
    values["probability"] = data.probability if data.probability is not None else DEFAULT_PROBABILITY[data.stage]
    values["close_date"] = data.close_date or today + timedelta(days=NEW_DEAL_CLOSE_DAYS)
    deal_id = conn.execute(insert(d).values(**values, position=0, created_at=now).returning(d.c.id)).scalar_one()
    _put_on_top(conn, deal_id, data.stage)
    return get(conn, deal_id, today)


def update_deal(conn: Connection, deal_id: int, data: DealIn, today: date, now: datetime, user: CurrentUser) -> dict:
    """Save the form. A stage change resets probability and puts the deal on top of its new column."""
    old = get_row(conn, d, deal_id, "deal")
    _check_links(conn, data)
    values = data.model_dump(exclude={"stage"}) | changed_by(user)
    if values["probability"] is None:
        values["probability"] = old["probability"]
    if values["close_date"] is None:
        values["close_date"] = old["close_date"]
    conn.execute(update(d).where(d.c.id == deal_id).values(**values))
    if data.stage != old["stage"]:
        change_stage(conn, deal_id, old["stage"], data.stage, today, now, user)
        _put_on_top(conn, deal_id, data.stage)
        _renumber(conn, _column_ids(conn, old["stage"], deal_id))
    return get(conn, deal_id, today)


def move(
    conn: Connection, deal_id: int, stage: str, position: int, today: date, now: datetime, user: CurrentUser
) -> dict:
    """Put a deal at `position` in `stage`'s column, renumbering both columns from 0."""
    old_stage = get_row(conn, d, deal_id, "deal")["stage"]
    target = _column_ids(conn, stage, deal_id)
    target.insert(min(position, len(target)), deal_id)
    if stage != old_stage:
        change_stage(conn, deal_id, old_stage, stage, today, now, user)
        _renumber(conn, _column_ids(conn, old_stage, deal_id))
    _renumber(conn, target)
    conn.execute(update(d).where(d.c.id == deal_id).values(**changed_by(user)))
    return get(conn, deal_id, today)


def delete_deal(conn: Connection, deal_id: int) -> None:
    """Delete a deal with its activities and stage history."""
    get_row(conn, d, deal_id, "deal")
    conn.execute(delete(db.activities).where(db.activities.c.deal_id == deal_id))
    conn.execute(delete(db.stage_changes).where(db.stage_changes.c.deal_id == deal_id))
    conn.execute(delete(d).where(d.c.id == deal_id))
