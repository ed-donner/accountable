"""Les quatre tables et leurs contraintes (spec 2.4)."""

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    Date,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    MetaData,
    String,
    Table,
    Text,
)

from .stages import OPEN_STAGES, Stage

MAX_NAME_LENGTH = 200
MAX_VALUE_CENTS = 99_999_999_999
CONTACT_STATUSES = ("lead", "qualified", "customer")
ACTIVITY_TYPES = ("note", "call", "email", "stage_change")

metadata = MetaData()


def _text(name: str) -> Column:
    return Column(name, Text, nullable=False, default="", server_default="")


def _id() -> Column:
    return Column("id", Integer, primary_key=True)


def _name() -> Column:
    return Column("name", String(MAX_NAME_LENGTH), nullable=False)


def _name_check() -> CheckConstraint:
    return CheckConstraint(f"length(trim(name)) BETWEEN 1 AND {MAX_NAME_LENGTH}", name="name_length")


def _one_of(column: str, values) -> CheckConstraint:
    allowed = ", ".join(f"'{value}'" for value in values)
    return CheckConstraint(f"{column} IN ({allowed})", name=f"{column}_allowed")


# sqlite_autoincrement : le numéro d'un enregistrement supprimé n'est jamais réattribué,
# pour qu'une ancienne adresse ne montre pas un autre enregistrement.
organizations = Table(
    "organizations",
    metadata,
    _id(),
    _name(),
    _text("website"),
    _text("industry"),
    _text("notes"),
    _name_check(),
    sqlite_autoincrement=True,
)

contacts = Table(
    "contacts",
    metadata,
    _id(),
    _name(),
    _text("email"),
    _text("phone"),
    _text("job_title"),
    Column("organization_id", ForeignKey("organizations.id", ondelete="SET NULL"), index=True),
    Column("status", String, nullable=False),
    _name_check(),
    _one_of("status", CONTACT_STATUSES),
    sqlite_autoincrement=True,
)

deals = Table(
    "deals",
    metadata,
    _id(),
    _name(),
    Column("organization_id", ForeignKey("organizations.id", ondelete="SET NULL"), index=True),
    Column("contact_id", ForeignKey("contacts.id", ondelete="SET NULL"), index=True),
    Column("stage", String, nullable=False),
    Column("value_cents", Integer, nullable=False),
    Column("probability", Integer, nullable=False),
    Column("close_date", Date),
    Column("position", Integer, nullable=False),
    Column("lost_from_stage", String),
    _name_check(),
    _one_of("stage", Stage),
    CheckConstraint(f"value_cents BETWEEN 0 AND {MAX_VALUE_CENTS}", name="value_range"),
    CheckConstraint("probability BETWEEN 0 AND 100", name="probability_range"),
    CheckConstraint("stage <> 'won' OR probability = 100", name="won_probability"),
    CheckConstraint("stage <> 'lost' OR probability = 0", name="lost_probability"),
    CheckConstraint("stage NOT IN ('won', 'lost') OR close_date IS NOT NULL", name="closed_date"),
    CheckConstraint("position >= 0", name="position_range"),
    CheckConstraint("(stage = 'lost') = (lost_from_stage IS NOT NULL)", name="lost_from_when_lost"),
    _one_of("lost_from_stage", OPEN_STAGES),
    Index("deals_by_column", "stage", "position"),
    sqlite_autoincrement=True,
)

activities = Table(
    "activities",
    metadata,
    _id(),
    Column("type", String, nullable=False),
    Column("contact_id", ForeignKey("contacts.id", ondelete="CASCADE"), index=True),
    Column("deal_id", ForeignKey("deals.id", ondelete="CASCADE"), index=True),
    Column("description", Text, nullable=False),
    Column("occurred_at", DateTime, nullable=False),
    Column("follow_up_date", Date),
    Column("done", Boolean(create_constraint=True, name="done_allowed"), nullable=False, default=False),
    _one_of("type", ACTIVITY_TYPES),
    CheckConstraint("(contact_id IS NULL) <> (deal_id IS NULL)", name="one_parent"),
    CheckConstraint("length(trim(description)) > 0", name="description_present"),
    CheckConstraint("NOT done OR follow_up_date IS NOT NULL", name="done_needs_follow_up"),
    CheckConstraint(
        "type <> 'stage_change' OR (deal_id IS NOT NULL AND follow_up_date IS NULL)",
        name="stage_change_on_deal",
    ),
    sqlite_autoincrement=True,
)
