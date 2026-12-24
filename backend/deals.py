from collections.abc import Callable
from datetime import date, datetime
from decimal import Decimal
from typing import Annotated

from fastapi import APIRouter, Depends, Response
from pydantic import BaseModel, Field, PlainSerializer
from sqlalchemy import func, select
from sqlalchemy.engine import Engine

from .clock import get_clock, timestamp
from .db import activities, contacts, deals, get_engine, organizations, write_transaction
from .deal_rules import OPEN_STAGES, Stage, deal_totals, transition
from .records import CalendarDate, Name, RecordId, check_organization, get_record, problem

router = APIRouter(prefix="/api/deals")
pipeline = APIRouter(prefix="/api/pipeline")
Database = Annotated[Engine, Depends(get_engine)]
Clock = Annotated[Callable[[], datetime], Depends(get_clock)]
query = select(
    deals, organizations.c.name.label("organization_name"), contacts.c.name.label("main_contact_name"),
).join(organizations, deals.c.organization_id == organizations.c.id).outerjoin(
    contacts, deals.c.main_contact_id == contacts.c.id,
)

# JSON numbers preserve individual deal values. Larger aggregate values need a
# decimal string to carry all their digits into the browser.
JSON_SAFE_INTEGER = 9_007_199_254_740_991


def serialize_cents(cents: int) -> int | str:
    return cents if cents <= JSON_SAFE_INTEGER else str(cents)


TotalCents = Annotated[int, PlainSerializer(serialize_cents, when_used="json")]


class DealInput(BaseModel):
    name: Name
    organization_id: RecordId
    main_contact_id: RecordId | None = None
    stage: Stage = "New"
    value: Annotated[Decimal, Field(ge=0, le=Decimal("90071992547409.91"), decimal_places=2)]
    probability: Annotated[Decimal, Field(ge=0, le=100, decimal_places=2)] | None = None
    expected_close_date: CalendarDate | None = None
    actual_close_date: CalendarDate | None = None


class Deal(BaseModel):
    id: int
    name: str
    organization_id: int
    organization_name: str
    main_contact_id: int | None
    main_contact_name: str | None
    stage: Stage
    value_cents: int
    probability_bps: int
    expected_close_date: date | None
    actual_close_date: date | None
    position: int


class Move(BaseModel):
    stage: Stage
    position: Annotated[int, Field(strict=True, ge=0)]


class StageTotals(BaseModel):
    count: int
    value_cents: TotalCents
    expected_cents: TotalCents | None


class DealTotals(BaseModel):
    open_value_cents: TotalCents
    expected_cents: TotalCents
    stages: dict[Stage, StageTotals]


class Board(BaseModel):
    deals: list[Deal]
    totals: DealTotals


def get_deal(connection, record_id):
    return get_record(connection, query, deals, record_id, "Deal")


def deal_rows(connection, *, organization_id=None, main_contact_id=None):
    statement = query.order_by(deals.c.stage, deals.c.position, deals.c.id)
    if organization_id is not None:
        statement = statement.where(deals.c.organization_id == organization_id)
    if main_contact_id is not None:
        statement = statement.where(deals.c.main_contact_id == main_contact_id)
    return connection.execute(statement).mappings().all()


def check_links(connection, body):
    check_organization(connection, body.organization_id, organizations)
    if body.main_contact_id is not None:
        owner = connection.scalar(select(contacts.c.organization_id).where(contacts.c.id == body.main_contact_id))
        if owner != body.organization_id:
            message = "Choose a main contact from this organization or clear the main contact."
            problem(422, message, main_contact_id=message)


def next_position(connection, stage):
    last = connection.scalar(select(func.max(deals.c.position)).where(deals.c.stage == stage))
    return 0 if last is None else last + 1


def close_position(connection, deal):
    connection.execute(deals.update().where(
        deals.c.stage == deal["stage"], deals.c.position > deal["position"],
    ).values(position=deals.c.position - 1))


def stage_history(connection, deal, stage, now):
    connection.execute(activities.insert().values(
        deal_id=deal["id"], type="Stage change", description=f"Moved from {deal['stage']} to {stage}",
        occurred_at=timestamp(now), from_stage=deal["stage"], to_stage=stage,
    ))


def deal_values(body, today, existing=None):
    if body.stage in OPEN_STAGES and body.actual_close_date is not None:
        problem(422, "Actual close dates are for closed deals.", actual_close_date="Choose Won or Lost first.")
    changes = body.model_dump(exclude_unset=True, include={"expected_close_date", "actual_close_date"})
    if body.probability is not None:
        changes["probability_bps"] = int(body.probability * 100)
    return {
        **body.model_dump(include={"name", "organization_id", "main_contact_id"}),
        "value_cents": int(body.value * 100),
        **transition(body.stage, today, existing, changes),
    }


@router.get("", response_model=list[Deal])
def list_deals(engine: Database, organization_id: int | None = None, main_contact_id: int | None = None):
    with engine.connect() as connection:
        return deal_rows(connection, organization_id=organization_id, main_contact_id=main_contact_id)


@router.get("/{record_id}", response_model=Deal)
def read_deal(record_id: int, engine: Database):
    with engine.connect() as connection:
        return get_deal(connection, record_id)


@router.post("", status_code=201, response_model=Deal)
def create_deal(body: DealInput, engine: Database, clock: Clock):
    with write_transaction(engine) as connection:
        check_links(connection, body)
        values = deal_values(body, clock().date())
        record_id = connection.execute(deals.insert().values(
            **values, position=next_position(connection, body.stage),
        )).inserted_primary_key[0]
        return get_deal(connection, record_id)


@router.put("/{record_id}", response_model=Deal)
def edit_deal(record_id: int, body: DealInput, engine: Database, clock: Clock):
    with write_transaction(engine) as connection:
        existing = get_deal(connection, record_id)
        check_links(connection, body)
        now = clock()
        values = deal_values(body, now.date(), existing)
        if body.stage != existing["stage"]:
            values["position"] = next_position(connection, body.stage)
            close_position(connection, existing)
            stage_history(connection, existing, body.stage, now)
        connection.execute(deals.update().where(deals.c.id == record_id).values(**values))
        return get_deal(connection, record_id)


@router.get("/{record_id}/deletion")
def preview_deletion(record_id: int, engine: Database):
    with engine.connect() as connection:
        get_deal(connection, record_id)
    return {
        "allowed": True,
        "message": "This deletes the deal’s activities, follow-ups, and stage history. Its organization and contacts are kept.",
    }


@router.delete("/{record_id}", status_code=204)
def delete_deal(record_id: int, engine: Database):
    with write_transaction(engine) as connection:
        existing = get_deal(connection, record_id)
        close_position(connection, existing)
        connection.execute(deals.delete().where(deals.c.id == record_id))
    return Response(status_code=204)


def board(connection):
    records = deal_rows(connection)
    return {"deals": records, "totals": deal_totals(records)}


def column_ids(connection, stage, exclude_id):
    return connection.scalars(select(deals.c.id).where(
        deals.c.stage == stage, deals.c.id != exclude_id,
    ).order_by(deals.c.position, deals.c.id)).all()


def save_positions(connection, ids):
    for position, record_id in enumerate(ids):
        connection.execute(deals.update().where(deals.c.id == record_id).values(position=position))


@pipeline.get("", response_model=Board)
def read_pipeline(engine: Database):
    with engine.connect() as connection:
        return board(connection)


@pipeline.put("/{record_id}/move", response_model=Board)
def move_deal(record_id: int, body: Move, engine: Database, clock: Clock):
    with write_transaction(engine) as connection:
        existing = get_deal(connection, record_id)
        destination = list(column_ids(connection, body.stage, record_id))
        if body.position > len(destination):
            problem(422, "This position is no longer available. Refresh the board and try again.")
        destination.insert(body.position, record_id)
        if existing["stage"] != body.stage:
            now = clock()
            connection.execute(deals.update().where(deals.c.id == record_id).values(
                **transition(body.stage, now.date(), existing),
            ))
            save_positions(connection, column_ids(connection, existing["stage"], record_id))
            stage_history(connection, existing, body.stage, now)
        save_positions(connection, destination)
        return board(connection)
