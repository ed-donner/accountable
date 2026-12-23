"""Contenu des réponses (spec 2.5). Les types du frontend en sont tirés."""

from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel

from .stages import Stage
from .validation import ContactStatus


class Link(BaseModel):
    id: int
    name: str


class Activity(BaseModel):
    id: int
    type: Literal["note", "call", "email", "stage_change"]
    description: str
    occurred_at: datetime
    follow_up_date: date | None
    done: bool
    is_overdue: bool
    contact: Link | None
    deal: Link | None


class Deal(BaseModel):
    id: int
    name: str
    stage: Stage
    value_cents: int
    probability: int
    close_date: date | None
    position: int
    lost_from_stage: Stage | None
    organization: Link | None
    contact: Link | None
    activity_count: int
    is_overdue: bool


class DealPage(Deal):
    activities: list[Activity]


class Contact(BaseModel):
    id: int
    name: str
    email: str
    phone: str
    job_title: str
    status: ContactStatus
    organization: Link | None
    deal_count: int
    activity_count: int


class ContactPage(Contact):
    deals: list[Deal]
    activities: list[Activity]


class Organization(BaseModel):
    id: int
    name: str
    website: str
    industry: str
    notes: str
    contact_count: int
    deal_count: int
    open_value_cents: int


class OrganizationPage(Organization):
    contacts: list[Contact]
    deals: list[Deal]


class KeyFigures(BaseModel):
    won_value_cents: int
    won_count: int
    open_value_cents: int
    expected_value_cents: int


class Month(BaseModel):
    month: str
    won_value_cents: int
    won_count: int


class FunnelStep(BaseModel):
    stage: Stage
    value_cents: int


class Dashboard(BaseModel):
    key_figures: KeyFigures
    months: list[Month]
    funnel: list[FunnelStep]
    follow_ups: list[Activity]
    recent_activities: list[Activity]
