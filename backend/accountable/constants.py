"""Stages, statuses and activity types: the single source the frontend reads via /api/meta."""

from typing import TypedDict


class Stage(TypedDict):
    id: str
    label: str
    probability: int
    open: bool


STAGES: list[Stage] = [
    {"id": "new", "label": "New", "probability": 10, "open": True},
    {"id": "qualified", "label": "Qualified", "probability": 25, "open": True},
    {"id": "proposal", "label": "Proposal", "probability": 50, "open": True},
    {"id": "negotiation", "label": "Negotiation", "probability": 75, "open": True},
    {"id": "won", "label": "Won", "probability": 100, "open": False},
    {"id": "lost", "label": "Lost", "probability": 0, "open": False},
]
STAGE_IDS = [s["id"] for s in STAGES]
STAGE_LABEL = {s["id"]: s["label"] for s in STAGES}
STAGE_PROBABILITY = {s["id"]: s["probability"] for s in STAGES}
OPEN_STAGES = [s["id"] for s in STAGES if s["open"]]

STATUSES = [
    {"id": "lead", "label": "Lead"},
    {"id": "qualified", "label": "Qualified"},
    {"id": "customer", "label": "Customer"},
]
STATUS_IDS = [s["id"] for s in STATUSES]
STATUS_LABEL = {s["id"]: s["label"] for s in STATUSES}
STATUS_RANK = {s: i for i, s in enumerate(STATUS_IDS)}

USER_ACTIVITY_TYPES = [
    {"id": "note", "label": "Note"},
    {"id": "call", "label": "Call"},
    {"id": "email", "label": "Email"},
]
USER_TYPE_IDS = [t["id"] for t in USER_ACTIVITY_TYPES]
SYSTEM_TYPE_IDS = ["stage_change", "status_change"]
