from datetime import date, datetime
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, Response
from pydantic import AwareDatetime, BaseModel, StringConstraints, field_validator
from sqlalchemy import func, select
from sqlalchemy.engine import Engine

from .clock import timestamp
from .db import activities, contacts, deals, get_engine, organizations, write_transaction
from .records import CalendarDate, problem

router = APIRouter(prefix="/api")
Database = Annotated[Engine, Depends(get_engine)]
Owner = Literal["contacts", "deals"]
ManualType = Literal["Note", "Call", "Email"]
query = select(
    activities, func.coalesce(contacts.c.name, deals.c.name).label("owner_name"),
).select_from(
    activities.outerjoin(contacts, activities.c.contact_id == contacts.c.id)
    .outerjoin(deals, activities.c.deal_id == deals.c.id)
)


class ActivityInput(BaseModel):
    type: ManualType
    description: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=10000)]
    occurred_at: AwareDatetime
    follow_up_date: CalendarDate | None = None

    @field_validator("occurred_at", mode="before")
    @classmethod
    def validate_timestamp(cls, value):
        if isinstance(value, datetime) or (isinstance(value, str) and "T" in value):
            return value
        raise ValueError("Enter the date and time the activity happened.")


class Activity(BaseModel):
    id: int
    contact_id: int | None
    deal_id: int | None
    owner_name: str
    type: ManualType | Literal["Stage change"]
    description: str
    occurred_at: AwareDatetime
    follow_up_date: date | None
    completed: bool
    from_stage: str | None
    to_stage: str | None


def owner_column(connection, owner, owner_id):
    table, column = (contacts, activities.c.contact_id) if owner == "contacts" else (deals, activities.c.deal_id)
    if connection.scalar(select(table.c.id).where(table.c.id == owner_id)) is None:
        problem(404, "Activity owner was not found.")
    return column


def get_activity(connection, activity_id, *scope):
    row = connection.execute(query.where(activities.c.id == activity_id, *scope)).mappings().one_or_none()
    if row is None:
        problem(404, "Activity was not found.")
    return row


def require_manual(activity):
    if activity["type"] == "Stage change":
        problem(409, "Stage changes are saved history. Edit the deal to change its current stage.")


def manual_values(body):
    return {**body.model_dump(), "occurred_at": timestamp(body.occurred_at)}


def recent_activities(connection, limit):
    return connection.execute(query.order_by(
        activities.c.occurred_at.desc(), activities.c.id.desc(),
    ).limit(limit)).mappings().all()


def follow_up_query():
    return query.where(activities.c.follow_up_date.is_not(None), activities.c.completed.is_(False)).order_by(
        activities.c.follow_up_date, activities.c.id,
    )


@router.get("/{owner}/{owner_id}/activities", response_model=list[Activity])
def list_activities(owner: Owner, owner_id: int, engine: Database):
    with engine.connect() as connection:
        column = owner_column(connection, owner, owner_id)
        return connection.execute(query.where(column == owner_id).order_by(
            activities.c.occurred_at.desc(), activities.c.id.desc(),
        )).mappings().all()


@router.post("/{owner}/{owner_id}/activities", status_code=201, response_model=Activity)
def create_activity(owner: Owner, owner_id: int, body: ActivityInput, engine: Database):
    with write_transaction(engine) as connection:
        column = owner_column(connection, owner, owner_id)
        result = connection.execute(activities.insert().values({column: owner_id, **manual_values(body)}))
        return get_activity(connection, result.inserted_primary_key[0])


@router.put("/{owner}/{owner_id}/activities/{activity_id}", response_model=Activity)
def edit_activity(owner: Owner, owner_id: int, activity_id: int, body: ActivityInput, engine: Database):
    with write_transaction(engine) as connection:
        column = owner_column(connection, owner, owner_id)
        activity = get_activity(connection, activity_id, column == owner_id)
        require_manual(activity)
        connection.execute(activities.update().where(activities.c.id == activity_id).values(
            **manual_values(body), completed=activity["completed"] if body.follow_up_date else False,
        ))
        return get_activity(connection, activity_id)


@router.get("/{owner}/{owner_id}/activities/{activity_id}/deletion")
def preview_deletion(owner: Owner, owner_id: int, activity_id: int, engine: Database):
    with engine.connect() as connection:
        column = owner_column(connection, owner, owner_id)
        activity = get_activity(connection, activity_id, column == owner_id)
        require_manual(activity)
        message = "This permanently deletes the activity"
        if activity["follow_up_date"]:
            message += " and its follow-up"
        return {"allowed": True, "message": message + "."}


@router.delete("/{owner}/{owner_id}/activities/{activity_id}", status_code=204)
def delete_activity(owner: Owner, owner_id: int, activity_id: int, engine: Database):
    with write_transaction(engine) as connection:
        column = owner_column(connection, owner, owner_id)
        require_manual(get_activity(connection, activity_id, column == owner_id))
        connection.execute(activities.delete().where(activities.c.id == activity_id))
    return Response(status_code=204)


@router.post("/activities/{activity_id}/complete", response_model=Activity)
def complete_follow_up(activity_id: int, engine: Database):
    with write_transaction(engine) as connection:
        activity = get_activity(connection, activity_id)
        if not activity["follow_up_date"]:
            problem(409, "This activity has no follow-up date.")
        connection.execute(activities.update().where(activities.c.id == activity_id).values(completed=True))
        return get_activity(connection, activity_id)


@router.get("/organizations/{organization_id}/next-follow-up", response_model=Activity | None)
def next_follow_up(organization_id: int, engine: Database):
    with engine.connect() as connection:
        if connection.scalar(select(organizations.c.id).where(organizations.c.id == organization_id)) is None:
            problem(404, "Organization was not found.")
        statement = follow_up_query().where(
            (contacts.c.organization_id == organization_id) | (deals.c.organization_id == organization_id),
        ).limit(1)
        return connection.execute(statement).mappings().one_or_none()
