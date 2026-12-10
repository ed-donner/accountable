"""Request models with the field rules of R20–R24. Blank text fields are stored as null."""

from __future__ import annotations

import datetime as dt
import re
from decimal import Decimal
from typing import Annotated, Literal

from pydantic import AfterValidator, BaseModel, BeforeValidator, ConfigDict, EmailStr, Field, field_validator


def _blank_to_none(v):
    if isinstance(v, str):
        v = v.strip()
        return v or None
    return v


def _required_text(v):
    if isinstance(v, str):
        v = v.strip()
    return v


_WEBSITE = re.compile(r"^(https?://)?([a-z0-9-]+\.)+[a-z]{2,}(:\d+)?(/\S*)?$", re.IGNORECASE)


def _website(v: str | None) -> str | None:
    if v is None:
        return None
    if not _WEBSITE.match(v):
        raise ValueError("Enter a website like example.com")
    return v if re.match(r"^https?://", v, re.IGNORECASE) else f"https://{v}"


Optional = Annotated[str | None, BeforeValidator(_blank_to_none)]
Required = Annotated[str, BeforeValidator(_required_text), Field(min_length=1, max_length=200)]
Description = Annotated[str, BeforeValidator(_required_text), Field(min_length=1, max_length=2000)]
Website = Annotated[str | None, BeforeValidator(_blank_to_none), AfterValidator(_website)]
Email = Annotated[EmailStr | None, BeforeValidator(_blank_to_none)]
Stage = Literal["new", "qualified", "proposal", "negotiation", "won", "lost"]
Status = Literal["lead", "qualified", "customer"]
UserType = Literal["note", "call", "email"]


class Model(BaseModel):
    model_config = ConfigDict(extra="ignore")


class OrganizationIn(Model):
    name: Required
    website: Website = None
    industry: Optional = None
    notes: Optional = None


class ContactIn(Model):
    name: Required
    email: Email = None
    phone: Optional = None
    job_title: Optional = None
    organization_id: int | None = None
    status: Status = "lead"


class DealIn(Model):
    name: Required
    organization_id: int | None = None
    contact_id: int | None = None
    stage: Stage = "new"
    value: Decimal = Field(ge=0, le=Decimal(1_000_000_000))
    probability: int | None = Field(default=None, ge=0, le=100)
    close_date: dt.date | None = None

    @field_validator("value")
    @classmethod
    def _two_decimals(cls, v: Decimal) -> Decimal:
        if v != v.quantize(Decimal("0.01")):
            raise ValueError("Use at most two decimal places")
        return v

    @field_validator("close_date", mode="before")
    @classmethod
    def _blank_date(cls, v):
        return _blank_to_none(v)


class MoveIn(Model):
    stage: Stage
    index: int = Field(ge=0)


class ActivityIn(Model):
    type: UserType
    description: Description
    occurred_at: dt.datetime | None = None
    contact_id: int | None = None
    deal_id: int | None = None
    follow_up_date: dt.date | None = None
    done: bool = False

    @field_validator("follow_up_date", "occurred_at", mode="before")
    @classmethod
    def _blank(cls, v):
        return _blank_to_none(v)


class DoneIn(Model):
    done: bool
