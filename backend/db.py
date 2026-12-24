import os
from pathlib import Path

from fastapi import Request
from sqlalchemy import (
    Boolean, CheckConstraint, Column, Date, ForeignKey, Index, Integer,
    MetaData, String, Table, Text, URL, create_engine, event, func, select,
)

metadata = MetaData()

initialized = Table(
    "initialized", metadata,
    Column("id", Integer, primary_key=True),
)

record_ids = Table(
    "record_ids", metadata,
    Column("table_name", String, primary_key=True),
    Column("last_id", Integer, nullable=False),
)

organizations = Table(
    "organizations", metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("website", String),
    Column("industry", String),
    Column("notes", Text),
)

contacts = Table(
    "contacts", metadata,
    Column("id", Integer, primary_key=True),
    Column("organization_id", ForeignKey("organizations.id", ondelete="RESTRICT"), nullable=False, index=True),
    Column("name", String, nullable=False),
    Column("email", String),
    Column("phone", String),
    Column("job_title", String),
    Column("status", String, nullable=False),
    CheckConstraint("status IN ('Lead', 'Qualified', 'Customer')"),
)

deals = Table(
    "deals", metadata,
    Column("id", Integer, primary_key=True),
    Column("organization_id", ForeignKey("organizations.id", ondelete="RESTRICT"), nullable=False, index=True),
    Column("main_contact_id", ForeignKey("contacts.id", ondelete="SET NULL"), index=True),
    Column("name", String, nullable=False),
    Column("stage", String, nullable=False),
    Column("value_cents", Integer, nullable=False),
    Column("probability_bps", Integer, nullable=False),
    Column("expected_close_date", Date),
    Column("actual_close_date", Date),
    Column("position", Integer, nullable=False),
    CheckConstraint("stage IN ('New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost')"),
    CheckConstraint("value_cents >= 0"),
    CheckConstraint("probability_bps BETWEEN 0 AND 10000"),
    CheckConstraint("(stage IN ('Won', 'Lost')) = (actual_close_date IS NOT NULL)"),
    CheckConstraint("(stage != 'Won' OR probability_bps = 10000) AND (stage != 'Lost' OR probability_bps = 0)"),
    CheckConstraint("position >= 0"),
    Index("ix_deal_stage_position", "stage", "position"),
)

activities = Table(
    "activities", metadata,
    Column("id", Integer, primary_key=True),
    Column("contact_id", ForeignKey("contacts.id", ondelete="CASCADE"), index=True),
    Column("deal_id", ForeignKey("deals.id", ondelete="CASCADE"), index=True),
    Column("type", String, nullable=False),
    Column("description", Text, nullable=False),
    # Fixed-width ISO 8601 UTC timestamps sort lexically in SQLite.
    Column("occurred_at", String, nullable=False, index=True),
    Column("follow_up_date", Date),
    Column("completed", Boolean, nullable=False, default=False),
    Column("from_stage", String),
    Column("to_stage", String),
    CheckConstraint("(contact_id IS NULL) != (deal_id IS NULL)"),
    CheckConstraint("type IN ('Note', 'Call', 'Email', 'Stage change')"),
    CheckConstraint("type != 'Stage change' OR (deal_id IS NOT NULL AND from_stage IS NOT NULL "
                    "AND to_stage IS NOT NULL AND follow_up_date IS NULL)"),
    CheckConstraint("follow_up_date IS NOT NULL OR completed = 0"),
)

DEFAULT_DB = Path(__file__).resolve().parents[1] / "accountable.db"


def make_engine(path: str | Path | None = None):
    path = Path(path or os.environ.get("ACCOUNTABLE_DB_PATH", DEFAULT_DB)).resolve()
    path.parent.mkdir(parents=True, exist_ok=True)
    engine = create_engine(URL.create("sqlite", database=str(path)))

    @event.listens_for(engine, "connect")
    def configure_sqlite(connection, _):
        connection.isolation_level = None
        connection.execute("PRAGMA foreign_keys = ON")

    @event.listens_for(engine, "begin")
    def begin_transaction(connection):
        # Lock before the first read in a write transaction so concurrent writes
        # cannot validate the same old relationships or calculate the same position.
        if connection.get_execution_options().get("write"):
            connection.exec_driver_sql("BEGIN IMMEDIATE")
        else:
            connection.exec_driver_sql("BEGIN")

    return engine


def get_engine(request: Request):
    return request.app.state.engine


def write_transaction(engine):
    return engine.execution_options(write=True).begin()


def initialize_record_ids(connection):
    # Populate only missing counters so existing databases keep their record IDs
    # and a reset can never make an old URL point to a new record.
    existing = set(connection.scalars(select(record_ids.c.table_name)))
    for table in (organizations, contacts, deals, activities):
        if table.name not in existing:
            last_id = connection.scalar(select(func.max(table.c.id))) or 0
            connection.execute(record_ids.insert().values(table_name=table.name, last_id=last_id))


def insert_record(connection, table, values):
    record_id = connection.execute(
        record_ids.update().where(record_ids.c.table_name == table.name)
        .values(last_id=record_ids.c.last_id + 1).returning(record_ids.c.last_id)
    ).scalar_one()
    connection.execute(table.insert().values({table.c.id: record_id, **values}))
    return record_id
