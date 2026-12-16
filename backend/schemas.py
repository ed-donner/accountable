"""Request and response models."""

from datetime import date, datetime
from typing import Annotated, Literal

from pydantic import BaseModel, Field, StringConstraints, model_validator

from backend.rules import changed_by_other

Stage = Literal["new", "qualified", "proposal", "negotiation", "won", "lost"]
Status = Literal["lead", "qualified", "customer"]
ActivityType = Literal["note", "call", "email"]
Required = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]
Optional = Annotated[str, StringConstraints(strip_whitespace=True)]
Email = Annotated[str, StringConstraints(strip_whitespace=True, pattern=r"^$|^[^@\s]+@[^@\s]+\.[^@\s]+$")]

MAX_VALUE = 1_000_000_000_000
"""The largest deal value, $1 trillion: it fits SQLite and JavaScript numbers."""


class Who(BaseModel):
    """Who added a record, and who else changed it last, by the names they had then."""

    added_by: str
    changed_by: str | None

    @model_validator(mode="before")
    @classmethod
    def from_columns(cls, row):
        return {**row, "added_by": row["created_by_name"], "changed_by": changed_by_other(row)}


class Ref(BaseModel):
    id: int
    name: str


# Organizations


class OrganizationIn(BaseModel):
    name: Required
    website: Optional = ""
    industry: Optional = ""
    notes: str = ""


class OrganizationRow(Who):
    id: int
    name: str
    website: str
    industry: str
    notes: str
    created_at: datetime
    contact_count: int
    deal_count: int
    open_deal_count: int
    open_value: int


# Contacts


class ContactIn(BaseModel):
    name: Required
    email: Email = ""
    phone: Optional = ""
    job_title: Optional = ""
    organization_id: int | None = None
    status: Status = "lead"


class ContactRow(Who):
    id: int
    name: str
    email: str
    phone: str
    job_title: str
    organization_id: int | None
    organization_name: str | None
    status: Status
    created_at: datetime


class ContactList(BaseModel):
    items: list[ContactRow]
    counts: dict[str, int]


# Deals


class DealIn(BaseModel):
    name: Required
    organization_id: int
    contact_id: int | None = None
    stage: Stage = "new"
    value: int = Field(ge=0, le=MAX_VALUE)
    probability: int | None = Field(default=None, ge=0, le=100)
    close_date: date | None = None


class DealRow(Who):
    id: int
    name: str
    organization_id: int
    organization_name: str
    contact_id: int | None
    contact_name: str | None
    stage: Stage
    value: int
    probability: int
    expected_revenue: float
    close_date: date
    position: int
    late: bool
    days_late: int
    created_at: datetime


class DealDetail(DealRow):
    activity_count: int


class MoveIn(BaseModel):
    stage: Stage
    position: int = Field(ge=0)


# Organization and contact details (they include deals)


class OrganizationDetail(OrganizationRow):
    contacts: list[ContactRow]
    deals: list[DealRow]


class ContactDetail(ContactRow):
    deals: list[DealRow]
    activity_count: int
    deal_count: int


# Activities


class ActivityIn(BaseModel):
    type: ActivityType
    contact_id: int | None = None
    deal_id: int | None = None
    description: Required
    happened_at: datetime | None = None
    follow_up_date: date | None = None
    done: bool = False


class ActivityUpdate(BaseModel):
    type: ActivityType | None = None
    description: Required | None = None
    happened_at: datetime | None = None
    follow_up_date: date | None = None
    done: bool | None = None


class ActivityOut(Who):
    id: int
    type: ActivityType
    contact_id: int | None
    deal_id: int | None
    description: str
    happened_at: datetime
    follow_up_date: date | None
    done: bool


# Timelines and dashboard


class TimelineEntry(BaseModel):
    kind: Literal["activity", "stage_change"]
    id: int
    at: datetime
    type: ActivityType | None = None
    description: str | None = None
    follow_up_date: date | None = None
    done: bool = False
    follow_up_state: Literal["overdue", "upcoming"] | None = None
    added_by: str | None = None
    changed_by: str | None = None
    from_stage: Stage | None = None
    to_stage: Stage | None = None
    contact: Ref | None = None
    deal: Ref | None = None


class Summary(BaseModel):
    revenue_this_month: int
    revenue_last_month: int
    open_value: int
    open_count: int
    expected_revenue: float
    win_rate: float | None
    won_12_months: int
    lost_12_months: int


class MonthFigures(BaseModel):
    month: str
    revenue: int
    won: int
    lost: int


class StageTotal(BaseModel):
    stage: Stage
    count: int
    value: int
    expected_revenue: float


class FunnelStage(BaseModel):
    stage: Stage
    value: int


class FollowUp(BaseModel):
    id: int
    type: ActivityType
    description: str
    follow_up_date: date
    days_late: int
    contact: Ref | None
    deal: Ref | None


class FollowUps(BaseModel):
    overdue: list[FollowUp]
    upcoming: list[FollowUp]


class Dashboard(BaseModel):
    today: date
    summary: Summary
    months: list[MonthFigures]
    funnel: list[FunnelStage]
    open_stages: list[StageTotal]
    follow_ups: FollowUps
    recent: list[TimelineEntry]
