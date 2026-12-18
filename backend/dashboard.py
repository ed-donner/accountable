"""Every dashboard figure, worked out from the data for a given day."""

from collections import defaultdict
from datetime import date, timedelta

from sqlalchemy import Connection, select

from backend import db, timeline
from backend.repo.deals import list_deals
from backend.rules import FUNNEL_STAGES, OPEN_STAGES, UPCOMING_DAYS, furthest_funnel_index

MONTHS = 12


def month_key(day: date) -> str:
    return f"{day.year:04d}-{day.month:02d}"


def last_months(today: date, count: int = MONTHS) -> list[str]:
    """Month keys, oldest first, ending with today's month."""
    keys = []
    year, month = today.year, today.month
    for _ in range(count):
        keys.append(f"{year:04d}-{month:02d}")
        year, month = (year - 1, 12) if month == 1 else (year, month - 1)
    return keys[::-1]


def _months(deals: list[dict], keys: list[str]) -> list[dict]:
    figures = {k: {"revenue": 0, "won": 0, "lost": 0} for k in keys}
    for deal in deals:
        month = figures.get(month_key(deal["close_date"]))
        if month and deal["stage"] == "won":
            month["revenue"] += deal["value"]
            month["won"] += 1
        elif month and deal["stage"] == "lost":
            month["lost"] += 1
    return [{"month": k, **f} for k, f in figures.items()]


def _summary(deals: list[dict], months: list[dict]) -> dict:
    open_deals = [d for d in deals if d["stage"] in OPEN_STAGES]
    won = sum(m["won"] for m in months)
    lost = sum(m["lost"] for m in months)
    return {
        "revenue_this_month": months[-1]["revenue"],
        "revenue_last_month": months[-2]["revenue"],
        "open_value": sum(d["value"] for d in open_deals),
        "open_count": len(open_deals),
        "expected_revenue": sum(d["expected_revenue"] for d in open_deals),
        "win_rate": won / (won + lost) if won + lost else None,
        "won_12_months": won,
        "lost_12_months": lost,
    }


def _funnel(conn: Connection, deals: list[dict]) -> list[dict]:
    """Value of deals that reached each stage, by their furthest stage in history."""
    reached = defaultdict(list)
    for change in conn.execute(select(db.stage_changes)).mappings():
        reached[change["deal_id"]] += [change["from_stage"], change["to_stage"]]
    totals = [0] * len(FUNNEL_STAGES)
    for deal in deals:
        for i in range(furthest_funnel_index([deal["stage"], *reached[deal["id"]]]) + 1):
            totals[i] += deal["value"]
    return [{"stage": stage, "value": total} for stage, total in zip(FUNNEL_STAGES, totals)]


def _open_stages(deals: list[dict]) -> list[dict]:
    return [
        {
            "stage": stage,
            "count": len(in_stage := [d for d in deals if d["stage"] == stage]),
            "value": sum(d["value"] for d in in_stage),
            "expected_revenue": sum(d["expected_revenue"] for d in in_stage),
        }
        for stage in OPEN_STAGES
    ]


def _follow_ups(conn: Connection, today: date) -> dict:
    a = db.activities
    due = (
        a.c.done.is_(False),
        a.c.follow_up_date.is_not(None),
        a.c.follow_up_date <= today + timedelta(days=UPCOMING_DAYS),
    )
    entries = sorted(timeline.activity_entries(conn, today, *due), key=lambda e: (e["follow_up_date"], e["id"]))
    items = [{**e, "days_late": max((today - e["follow_up_date"]).days, 0)} for e in entries]
    return {
        "overdue": [i for i in items if i["follow_up_state"] == "overdue"],
        "upcoming": [i for i in items if i["follow_up_state"] == "upcoming"],
    }


def build(conn: Connection, today: date) -> dict:
    """Every figure, series and list on the dashboard."""
    deals = list_deals(conn, today)
    months = _months(deals, last_months(today))
    return {
        "today": today,
        "summary": _summary(deals, months),
        "months": months,
        "funnel": _funnel(conn, deals),
        "open_stages": _open_stages(deals),
        "follow_ups": _follow_ups(conn, today),
        "recent": timeline.recent(conn, today),
    }
