"""Tableau de bord : calculs (spec 1.2) et adresse de l'API."""

from collections.abc import Sequence
from datetime import date

from fastapi import APIRouter
from sqlalchemy import Connection, Row, select

from . import clock, responses
from .db import Db
from .queries import fetch_activities, newest_first, select_activities
from .schema import activities, deals
from .stages import OPEN_STAGES, Stage

MONTHS = 6
RECENT_ACTIVITIES = 10
FUNNEL_STAGES = [*OPEN_STAGES, Stage.WON]

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


def _period(today: date) -> list[str]:
    """Le mois en cours et les cinq précédents, « 2026-12 », du plus ancien au plus récent."""
    current = today.year * 12 + today.month - 1
    return [f"{index // 12:04}-{index % 12 + 1:02}" for index in range(current - MONTHS + 1, current + 1)]


def _month(day: date) -> str:
    return day.isoformat()[:7]


def _reached(deal: Row) -> Stage:
    """L'étape la plus avancée atteinte. Une affaire perdue s'arrête à l'étape d'où elle l'a été."""
    return Stage(deal.lost_from_stage if deal.stage == Stage.LOST else deal.stage)


def _figures(rows: Sequence[Row], today: date) -> dict:
    period = _period(today)
    open_deals = [deal for deal in rows if Stage(deal.stage).is_open]
    closed_in_period = [deal for deal in rows if not Stage(deal.stage).is_open and _month(deal.close_date) in period]

    months = []
    for month in period:
        won = [d.value_cents for d in closed_in_period if d.stage == Stage.WON and _month(d.close_date) == month]
        months.append({"month": month, "won_value_cents": sum(won), "won_count": len(won)})

    followed = [*open_deals, *closed_in_period]
    return {
        "key_figures": {
            "won_value_cents": months[-1]["won_value_cents"],
            "won_count": months[-1]["won_count"],
            "open_value_cents": sum(deal.value_cents for deal in open_deals),
            # Arrondi une seule fois, sur le total, la moitié vers le haut.
            "expected_value_cents": (sum(deal.value_cents * deal.probability for deal in open_deals) + 50) // 100,
        },
        "months": months,
        "funnel": [
            {
                "stage": stage,
                "value_cents": sum(deal.value_cents for deal in followed if _reached(deal).rank >= stage.rank),
            }
            for stage in FUNNEL_STAGES
        ],
    }


def _follow_ups(conn: Connection) -> list[dict]:
    """Toutes les relances non faites, par date : celles en retard arrivent donc en premier."""
    query = (
        select_activities()
        .where(activities.c.follow_up_date.is_not(None), activities.c.done.is_(False))
        .order_by(activities.c.follow_up_date, activities.c.id)
    )
    return fetch_activities(conn, query)


def _recent_activities(conn: Connection) -> list[dict]:
    query = select_activities().where(activities.c.occurred_at <= clock.now())
    return fetch_activities(conn, newest_first(query).limit(RECENT_ACTIVITIES))


@router.get("", response_model=responses.Dashboard)
def read(db: Db):
    with db.read() as conn:
        return {
            **_figures(conn.execute(select(deals)).all(), clock.today()),
            "follow_ups": _follow_ups(conn),
            "recent_activities": _recent_activities(conn),
        }
