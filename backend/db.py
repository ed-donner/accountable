"""Engine and table definitions (SQLAlchemy Core), for Postgres and for SQLite."""

from pathlib import Path

from sqlalchemy import (
    Boolean,
    Column,
    Date,
    DateTime,
    Engine,
    ForeignKey,
    Integer,
    MetaData,
    String,
    Table,
    Text,
    create_engine,
    event,
)
from sqlalchemy.engine import make_url

metadata = MetaData()


def who_columns() -> list[Column]:
    """Who added and last changed a row: the user's id and the name they had at the time."""
    return [
        Column("created_by_id", String, nullable=True),
        Column("created_by_name", String, nullable=False),
        Column("updated_by_id", String, nullable=True),
        Column("updated_by_name", String, nullable=False),
    ]


organizations = Table(
    "organizations",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("website", String, nullable=False, default=""),
    Column("industry", String, nullable=False, default=""),
    Column("notes", Text, nullable=False, default=""),
    Column("created_at", DateTime, nullable=False),
    *who_columns(),
)

contacts = Table(
    "contacts",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("email", String, nullable=False, default=""),
    Column("phone", String, nullable=False, default=""),
    Column("job_title", String, nullable=False, default=""),
    Column("organization_id", ForeignKey("organizations.id"), nullable=True),
    Column("status", String, nullable=False, default="lead"),
    Column("created_at", DateTime, nullable=False),
    *who_columns(),
)

deals = Table(
    "deals",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("organization_id", ForeignKey("organizations.id"), nullable=False),
    Column("contact_id", ForeignKey("contacts.id"), nullable=True),
    Column("stage", String, nullable=False),
    Column("value", Integer, nullable=False),
    Column("probability", Integer, nullable=False),
    Column("close_date", Date, nullable=False),
    Column("position", Integer, nullable=False, default=0),
    Column("created_at", DateTime, nullable=False),
    *who_columns(),
)

activities = Table(
    "activities",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("type", String, nullable=False),
    Column("contact_id", ForeignKey("contacts.id"), nullable=True),
    Column("deal_id", ForeignKey("deals.id"), nullable=True),
    Column("description", Text, nullable=False),
    Column("happened_at", DateTime, nullable=False),
    Column("follow_up_date", Date, nullable=True),
    Column("done", Boolean, nullable=False, default=False),
    *who_columns(),
)

stage_changes = Table(
    "stage_changes",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("deal_id", ForeignKey("deals.id"), nullable=False),
    Column("from_stage", String, nullable=False),
    Column("to_stage", String, nullable=False),
    Column("changed_at", DateTime, nullable=False),
)


def _enable_foreign_keys(dbapi_connection, _record) -> None:
    """SQLite ignores foreign keys unless each connection turns them on."""
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA foreign_keys=ON")
    cursor.close()


def make_engine(target: str | Path) -> Engine:
    """Engine for a database URL, or for the SQLite file at a path (its folder is created)."""
    url = make_url(f"sqlite:///{target}" if isinstance(target, Path) else target)
    if url.get_backend_name() == "postgresql":
        url = url.set(drivername="postgresql+psycopg")
        return create_engine(url, connect_args={"prepare_threshold": None})
    if url.database:
        Path(url.database).parent.mkdir(parents=True, exist_ok=True)
    engine = create_engine(url)
    event.listen(engine, "connect", _enable_foreign_keys)
    return engine


def create_all(engine: Engine) -> None:
    """Create any missing tables."""
    metadata.create_all(engine)
