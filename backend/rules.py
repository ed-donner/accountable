"""Business rules about stages, lateness and follow-ups. Pure functions, no database."""

from collections.abc import Mapping
from datetime import date, timedelta
from typing import Literal

STAGES = ("new", "qualified", "proposal", "negotiation", "won", "lost")
OPEN_STAGES = ("new", "qualified", "proposal", "negotiation")
FUNNEL_STAGES = ("new", "qualified", "proposal", "negotiation", "won")
STATUSES = ("lead", "qualified", "customer")
ACTIVITY_TYPES = ("note", "call", "email")

DEFAULT_PROBABILITY = {
    "new": 10,
    "qualified": 25,
    "proposal": 50,
    "negotiation": 75,
    "won": 100,
    "lost": 0,
}

UPCOMING_DAYS = 7

FollowUpState = Literal["overdue", "upcoming"] | None


def is_open(stage: str) -> bool:
    """Whether a stage is still open."""
    return stage in OPEN_STAGES


def is_late(deal: Mapping, today: date) -> bool:
    """An open deal whose close date is before today."""
    return is_open(deal["stage"]) and deal["close_date"] < today


def days_late(deal: Mapping, today: date) -> int:
    """How many days a late deal is past its close date, else 0."""
    return (today - deal["close_date"]).days if is_late(deal, today) else 0


def follow_up_state(activity: Mapping, today: date) -> FollowUpState:
    """Overdue before today, upcoming from today through 7 days, otherwise None."""
    due = activity.get("follow_up_date")
    if due is None or activity.get("done"):
        return None
    if due < today:
        return "overdue"
    if due <= today + timedelta(days=UPCOMING_DAYS):
        return "upcoming"
    return None


def stage_change_effects(old_stage: str, new_stage: str, today: date) -> dict:
    """What changes on a deal when its stage changes. Empty when the stage is the same.

    Returns the new `probability`, a `close_date` for Won and Lost, and
    `make_customer` for Won.
    """
    if old_stage == new_stage:
        return {}
    effects: dict = {"probability": DEFAULT_PROBABILITY[new_stage], "make_customer": new_stage == "won"}
    if not is_open(new_stage):
        effects["close_date"] = today
    return effects


def furthest_funnel_index(stages: list[str]) -> int:
    """Index in FUNNEL_STAGES of the furthest stage a deal reached, ignoring Lost."""
    return max((FUNNEL_STAGES.index(s) for s in stages if s in FUNNEL_STAGES), default=0)


def changed_by_other(row) -> str | None:
    """The name of whoever changed the row last, if that isn't the person who added it."""
    return None if row["updated_by_id"] == row["created_by_id"] else row["updated_by_name"]
