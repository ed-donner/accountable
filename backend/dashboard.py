from datetime import date

from fastapi import APIRouter
from pydantic import BaseModel
from sqlalchemy import select

from .activities import Activity, follow_up_query, recent_activities
from .db import deals
from .deal_rules import deal_totals, is_overdue
from .deals import Clock, Database, DealTotals, TotalCents

router = APIRouter(prefix="/api/dashboard")


class WonMonth(BaseModel):
    month: str
    count: int
    value_cents: TotalCents


class Dashboard(BaseModel):
    today: date
    totals: DealTotals
    won_months: list[WonMonth]
    overdue: list[Activity]
    upcoming: list[Activity]
    recent: list[Activity]


def month_number(day: date):
    return (day.year - 1) * 12 + day.month - 1


def won_sales(records, today):
    current = month_number(today)
    wins = {}
    for deal in records:
        if deal["stage"] == "Won":
            month = month_number(deal["actual_close_date"])
            win = wins.setdefault(month, {"count": 0, "value_cents": 0})
            win["count"] += 1
            win["value_cents"] += deal["value_cents"]

    first = min(max(0, current - 5), min(wins, default=current))
    last = max(current, max(wins, default=current))
    return [
        {
            "month": f"{number // 12 + 1:04d}-{number % 12 + 1:02d}",
            **wins.get(number, {"count": 0, "value_cents": 0}),
        }
        for number in range(first, last + 1)
    ]


@router.get("", response_model=Dashboard)
def dashboard(engine: Database, clock: Clock):
    with engine.connect() as connection:
        today = clock().date()
        records = connection.execute(select(deals)).mappings().all()
        overdue, upcoming = [], []
        for activity in connection.execute(follow_up_query()).mappings():
            group = overdue if is_overdue(activity["follow_up_date"], today) else upcoming
            group.append(activity)
        return {
            "today": today,
            "totals": deal_totals(records),
            "won_months": won_sales(records, today),
            "overdue": overdue,
            "upcoming": upcoming,
            "recent": recent_activities(connection, 10),
        }
