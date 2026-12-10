"""Dashboard figures (R60–R66), all computed here from current data, with "today" from config."""

from __future__ import annotations

import datetime as dt

from sqlalchemy import Connection, and_

from . import config, repo
from .constants import OPEN_STAGES, STAGE_IDS
from .db import activities

MONTHS = 12


def _month_start(d: dt.date, back: int = 0) -> dt.date:
    y, m = d.year, d.month - back
    while m <= 0:
        m += 12
        y -= 1
    return dt.date(y, m, 1)


def _month_key(iso: str) -> str:
    return iso[:7]


def build(conn: Connection) -> dict:
    today = config.today()
    this_month = _month_start(today)
    window_start = _month_start(today, MONTHS - 1).isoformat()
    next_month = dt.date(today.year + today.month // 12, today.month % 12 + 1, 1)
    window_end = (next_month - dt.timedelta(days=1)).isoformat()
    months = [_month_start(today, back).strftime("%Y-%m") for back in range(MONTHS - 1, -1, -1)]

    deals = repo.list_deals(conn)
    open_deals = [d for d in deals if d["stage"] in OPEN_STAGES]
    in_window = [
        d
        for d in deals
        if d["stage"] in ("won", "lost") and d["close_date"] and window_start <= d["close_date"] <= window_end
    ]
    won = [d for d in in_window if d["stage"] == "won"]
    lost = [d for d in in_window if d["stage"] == "lost"]

    def won_in(month: str) -> float:
        return round(
            sum(
                d["value"]
                for d in deals
                if d["stage"] == "won" and d["close_date"] and _month_key(d["close_date"]) == month
            ),
            2,
        )

    last_month = _month_start(today, 1).strftime("%Y-%m")
    kpis = {
        "open_value": round(sum(d["value"] for d in open_deals), 2),
        "open_count": len(open_deals),
        "expected_revenue": round(sum(d["expected_value"] for d in open_deals), 2),
        "won_this_month": won_in(this_month.strftime("%Y-%m")),
        "won_last_month": won_in(last_month),
        "won_this_month_count": sum(1 for d in won if _month_key(d["close_date"]) == this_month.strftime("%Y-%m")),
        "win_rate": round(100 * len(won) / (len(won) + len(lost)), 1) if (won or lost) else None,
        "won_12m_count": len(won),
        "lost_12m_count": len(lost),
        "late_count": sum(1 for d in open_deals if d["is_late"]),
    }

    monthly = []
    for m in months:
        monthly.append(
            {
                "month": m,
                "revenue_won": round(sum(d["value"] for d in won if _month_key(d["close_date"]) == m), 2),
                "won_count": sum(1 for d in won if _month_key(d["close_date"]) == m),
                "lost_count": sum(1 for d in lost if _month_key(d["close_date"]) == m),
            }
        )

    # R63: how much value reaches each stage: deals now at that stage or later, counting open
    # deals and deals won in the last 12 months; lost deals aren't counted.
    funnel = []
    for i, stage in enumerate(OPEN_STAGES + ["won"]):
        reached = [d for d in open_deals if STAGE_IDS.index(d["stage"]) >= i] + won
        funnel.append({"stage": stage, "value": round(sum(d["value"] for d in reached), 2), "count": len(reached)})

    # R64 and the pipeline strip: open stages from all open deals, Won and Lost for 12 months.
    stages = []
    for stage in STAGE_IDS:
        items = [d for d in (open_deals if stage in OPEN_STAGES else in_window) if d["stage"] == stage]
        items.sort(key=lambda d: d["position"])
        stages.append(
            {
                "stage": stage,
                "count": len(items),
                "value": round(sum(d["value"] for d in items), 2),
                "expected": round(sum(d["expected_value"] for d in items), 2) if stage in OPEN_STAGES else None,
                "late": sum(1 for d in items if d["is_late"]),
                "top": [{k: d[k] for k in ("id", "name", "value", "is_late")} for d in items[:3]],
            }
        )

    tasks = and_(activities.c.follow_up_date.isnot(None), activities.c.done.is_(False))
    week = (today + dt.timedelta(days=7)).isoformat()

    def by_due(rows: list[dict]) -> list[dict]:
        return sorted(rows, key=lambda a: (a["follow_up_date"], a["occurred_at"], a["id"]))

    overdue = by_due(repo.timeline(conn, and_(tasks, activities.c.follow_up_date < today.isoformat())))
    upcoming = by_due(
        repo.timeline(
            conn, and_(tasks, activities.c.follow_up_date >= today.isoformat(), activities.c.follow_up_date <= week)
        )
    )
    recent = repo.timeline(conn, activities.c.id.isnot(None), limit=10)

    return {
        "today": today.isoformat(),
        "kpis": kpis,
        "monthly": monthly,
        "funnel": funnel,
        "stages": stages,
        "overdue": overdue,
        "upcoming": upcoming,
        "recent": recent,
    }
