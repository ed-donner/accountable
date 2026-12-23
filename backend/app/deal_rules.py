"""Changement d'étape et places dans les colonnes (spec 1.5, 1.6 et 2.4).

Seul endroit où ces règles existent : la création, la modification et le déplacement
d'une affaire passent par ici. Ce module ne connaît ni l'API ni la base.
"""

from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from datetime import date

from .stages import Stage

CLOSE_DATE_INVALID = "Indiquez une date de conclusion, au plus tard aujourd'hui."
PROBABILITY_LOCKED = "La probabilité d'une affaire conclue ne peut pas être modifiée."


class DealRuleError(Exception):
    def __init__(self, field: str, message: str):
        super().__init__(message)
        self.field = field
        self.message = message


@dataclass(frozen=True)
class DealState:
    stage: Stage
    probability: int
    close_date: date | None
    lost_from_stage: Stage | None


def next_state(current: DealState | None, sent: Mapping, today: date) -> DealState:
    """L'état d'une affaire après la saisie `sent`, qui ne contient que les champs envoyés.

    `current` vaut None pour une affaire que l'on crée.
    """
    stage = Stage(sent.get("stage", current.stage if current else Stage.NEW))
    entering = current is None or stage != current.stage

    probability = sent.get("probability", stage.probability if entering else current.probability)
    close_date = sent.get("close_date", current.close_date if current else None)
    if stage.is_open:
        return DealState(stage, probability, close_date, None)

    if probability != stage.probability:
        raise DealRuleError("probability", PROBABILITY_LOCKED)
    if entering and "close_date" not in sent:
        close_date = today
    if close_date is None or close_date > today:
        raise DealRuleError("close_date", CLOSE_DATE_INVALID)
    return DealState(stage, probability, close_date, _lost_from(current, stage))


def _lost_from(current: DealState | None, stage: Stage) -> Stage | None:
    """Dernière étape ouverte avant la perte."""
    if stage != Stage.LOST:
        return None
    if current is None:
        return Stage.NEW
    if current.stage == Stage.LOST:
        return current.lost_from_stage
    return Stage.NEGOTIATION if current.stage == Stage.WON else current.stage


def stage_change_text(before: Stage, after: Stage) -> str:
    return f"Passée de {before.label} à {after.label}"


def place(column: Sequence[int], deal_id: int, position: int) -> list[int]:
    """L'ordre d'une colonne une fois l'affaire à `position`, sa place finale.

    L'affaire est d'abord retirée de la colonne si elle y est. Une place trop grande la met en dernier.
    """
    others = [other for other in column if other != deal_id]
    return [*others[:position], deal_id, *others[position:]]
