"""SQLite through SQLAlchemy Core: the four tables, the engine and per-request connections.

Deletes are carried out explicitly in rules.py (spec §3), so foreign keys here document
the links and SQLite's own enforcement (a PRAGMA, which would be raw SQL) stays off.
"""

from __future__ import annotations

from collections.abc import Iterator
from pathlib import Path
from typing import Annotated

from fastapi import Depends, Request
from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    Connection,
    Engine,
    ForeignKey,
    Index,
    Integer,
    MetaData,
    String,
    Table,
    Text,
    create_engine,
    or_,
)

metadata = MetaData()


def _timestamps() -> list[Column]:
    return [Column("created_at", String, nullable=False), Column("updated_at", String, nullable=False)]


organizations = Table(
    "organizations",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("website", String),
    Column("industry", String),
    Column("notes", Text),
    *_timestamps(),
)

contacts = Table(
    "contacts",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("email", String),
    Column("phone", String),
    Column("job_title", String),
    Column("organization_id", Integer, ForeignKey("organizations.id"), index=True),
    Column("status", String, nullable=False, default="lead"),
    *_timestamps(),
)

deals = Table(
    "deals",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("organization_id", Integer, ForeignKey("organizations.id"), index=True),
    Column("contact_id", Integer, ForeignKey("contacts.id"), index=True),
    Column("stage", String, nullable=False, default="new"),
    Column("value_cents", Integer, nullable=False),
    Column("probability", Integer, nullable=False),
    Column("close_date", String),
    Column("position", Integer, nullable=False, default=0),
    *_timestamps(),
    Index("ix_deals_stage_position", "stage", "position"),
)

_activity_contact = Column("contact_id", Integer, ForeignKey("contacts.id"), index=True)
_activity_deal = Column("deal_id", Integer, ForeignKey("deals.id"), index=True)

activities = Table(
    "activities",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("type", String, nullable=False),
    Column("description", Text, nullable=False),
    Column("occurred_at", String, nullable=False),
    _activity_contact,
    _activity_deal,
    Column("follow_up_date", String),
    Column("done", Boolean, nullable=False, default=False),
    *_timestamps(),
    CheckConstraint(or_(_activity_contact.isnot(None), _activity_deal.isnot(None)), name="activity_has_link"),
    Index("ix_activities_follow_up", "follow_up_date", "done"),
)


def make_engine(path: Path) -> Engine:
    path.parent.mkdir(parents=True, exist_ok=True)
    return create_engine(f"sqlite:///{path}", connect_args={"check_same_thread": False})


def create_tables(engine: Engine) -> None:
    metadata.create_all(engine)


def reset_tables(engine: Engine) -> None:
    metadata.drop_all(engine)
    metadata.create_all(engine)


def get_conn(request: Request) -> Iterator[Connection]:
    """One transaction per request: committed on success, rolled back on any error."""
    with request.app.state.engine.begin() as conn:
        yield conn


# A route's database connection, for parameters such as `conn: Conn`.
Conn = Annotated[Connection, Depends(get_conn)]
