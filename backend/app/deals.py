"""Affaires : adresses de l'API."""

from dataclasses import asdict

from fastapi import APIRouter
from sqlalchemy import Connection, select

from . import clock, responses
from .db import Db
from .deal_rules import DealState, next_state, place, stage_change_text
from .errors import NotFound
from .queries import check_link, delete_record, list_deals, only, timeline
from .schema import activities, contacts, deals, organizations
from .stages import Stage
from .validation import DealCreate, DealMove, DealUpdate, RecordId

router = APIRouter(prefix="/api/deals", tags=["deals"])


def get_page(conn: Connection, deal_id: int) -> dict:
    return {
        **only(list_deals(conn, deals.c.id == deal_id)),
        "activities": timeline(conn, deal_ids=[deal_id]),
    }


def _column(conn: Connection, stage: Stage) -> list[int]:
    query = select(deals.c.id).where(deals.c.stage == stage).order_by(deals.c.position, deals.c.id)
    return list(conn.scalars(query))


def _number(conn: Connection, column: list[int]) -> None:
    """Donne aux affaires d'une colonne les places 0, 1, 2… dans cet ordre."""
    for position, deal_id in enumerate(column):
        conn.execute(
            deals.update()
            .where(deals.c.id == deal_id, deals.c.position != position)
            .values(position=position)
        )


def _check_links(conn: Connection, sent: dict) -> None:
    check_link(conn, sent, "organization_id", organizations)
    check_link(conn, sent, "contact_id", contacts)


def _columns(sent: dict) -> dict:
    """Les champs sans règle d'étape, avec leur nom dans la base."""
    names = {"name": "name", "organization_id": "organization_id", "contact_id": "contact_id", "value": "value_cents"}
    return {column: sent[field] for field, column in names.items() if field in sent}


def _change(conn: Connection, deal_id: int, sent: dict, position: int | None = None) -> None:
    """Modifie une affaire. `position` est sa place voulue ; sinon elle ne bouge que si l'étape change."""
    row = conn.execute(select(deals).where(deals.c.id == deal_id)).one_or_none()
    if row is None:
        raise NotFound()
    before = DealState(
        Stage(row.stage),
        row.probability,
        row.close_date,
        Stage(row.lost_from_stage) if row.lost_from_stage else None,
    )
    after = next_state(before, sent, clock.today())
    conn.execute(deals.update().where(deals.c.id == deal_id).values({**_columns(sent), **asdict(after)}))

    if after.stage != before.stage:
        conn.execute(
            activities.insert().values(
                type="stage_change",
                deal_id=deal_id,
                description=stage_change_text(before.stage, after.stage),
                occurred_at=clock.now(),
            )
        )
        _number(conn, _column(conn, before.stage))
        position = position or 0  # depuis le formulaire, l'affaire arrive en haut de la colonne
    if position is not None:
        _number(conn, place(_column(conn, after.stage), deal_id, position))


@router.get("", response_model=list[responses.Deal])
def list_all(db: Db):
    with db.read() as conn:
        return list_deals(conn)


@router.post("", response_model=responses.DealPage, status_code=201)
def create(body: DealCreate, db: Db):
    sent = body.sent()
    with db.write() as conn:
        _check_links(conn, sent)
        state = next_state(None, sent, clock.today())
        values = {"value_cents": 0, **_columns(sent), **asdict(state), "position": 0}
        deal_id = conn.execute(deals.insert().values(values)).inserted_primary_key[0]
        _number(conn, place(_column(conn, state.stage), deal_id, 0))
        return get_page(conn, deal_id)


@router.get("/{deal_id}", response_model=responses.DealPage)
def read(deal_id: RecordId, db: Db):
    with db.read() as conn:
        return get_page(conn, deal_id)


@router.patch("/{deal_id}", response_model=responses.DealPage)
def update(deal_id: RecordId, body: DealUpdate, db: Db):
    sent = body.sent()
    with db.write() as conn:
        _check_links(conn, sent)
        _change(conn, deal_id, sent)
        return get_page(conn, deal_id)


@router.post("/{deal_id}/move", response_model=responses.DealPage)
def move(deal_id: RecordId, body: DealMove, db: Db):
    with db.write() as conn:
        _change(conn, deal_id, {"stage": body.stage}, body.position)
        return get_page(conn, deal_id)


@router.delete("/{deal_id}", status_code=204)
def delete(deal_id: RecordId, db: Db) -> None:
    with db.write() as conn:
        stage = conn.scalar(select(deals.c.stage).where(deals.c.id == deal_id))
        delete_record(conn, deals, deal_id)  # la base supprime aussi ses activités
        _number(conn, _column(conn, Stage(stage)))
