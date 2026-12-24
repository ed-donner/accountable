from collections.abc import Iterable, Mapping
from datetime import date
from typing import Literal

Stage = Literal["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"]
STAGE_DEFAULTS = dict(zip(
    ("New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"),
    (1000, 2500, 5000, 7500, 10000, 0),
    strict=True,
))
STAGES = tuple(STAGE_DEFAULTS)
OPEN_STAGES = STAGES[:4]
CLOSED_STAGES = STAGES[4:]


def transition(stage: Stage, today: date, previous: Mapping | None = None, changes: Mapping | None = None):
    previous = previous or {}
    changes = changes or {}
    old_stage = previous.get("stage")
    expected = previous.get("expected_close_date")
    actual = previous.get("actual_close_date")
    probability = STAGE_DEFAULTS[stage]
    if stage in OPEN_STAGES:
        expected = changes.get("expected_close_date", expected)
        actual = None
        if stage == old_stage:
            probability = changes.get("probability_bps", previous["probability_bps"])
    elif old_stage in CLOSED_STAGES and old_stage != stage:
        pass  # Keep the recorded actual date when switching between closed stages.
    else:
        if not previous:
            expected = changes.get("expected_close_date")
        actual = changes.get("actual_close_date") or actual or today
    return {
        "stage": stage,
        "expected_close_date": expected,
        "actual_close_date": actual,
        "probability_bps": probability,
    }


def is_overdue(due: date | None, today: date) -> bool:
    return due is not None and due < today


def deal_totals(records: Iterable[Mapping]):
    stages = {stage: {"count": 0, "value_cents": 0, "weighted": 0} for stage in STAGES}
    for deal in records:
        stage = stages[deal["stage"]]
        stage["count"] += 1
        stage["value_cents"] += deal["value_cents"]
        if deal["stage"] in OPEN_STAGES:
            stage["weighted"] += deal["value_cents"] * deal["probability_bps"]

    total = sum(stages[stage]["value_cents"] for stage in OPEN_STAGES)
    weighted = sum(stages[stage]["weighted"] for stage in OPEN_STAGES)
    return {
        "open_value_cents": total,
        "expected_cents": (weighted + 5000) // 10000,
        "stages": {
            name: {
                "count": stage["count"],
                "value_cents": stage["value_cents"],
                "expected_cents": (stage["weighted"] + 5000) // 10000 if name in OPEN_STAGES else None,
            }
            for name, stage in stages.items()
        },
    }
