"""Les étapes d'une affaire : ordre, probabilité habituelle, nom français."""

from enum import StrEnum


class Stage(StrEnum):
    NEW = "new"
    QUALIFIED = "qualified"
    PROPOSAL = "proposal"
    NEGOTIATION = "negotiation"
    WON = "won"
    LOST = "lost"

    @property
    def probability(self) -> int:
        return _PROBABILITIES[self]

    @property
    def label(self) -> str:
        return _LABELS[self]

    @property
    def is_open(self) -> bool:
        return self not in (Stage.WON, Stage.LOST)

    @property
    def rank(self) -> int:
        return list(Stage).index(self)


_PROBABILITIES = {
    Stage.NEW: 10,
    Stage.QUALIFIED: 20,
    Stage.PROPOSAL: 40,
    Stage.NEGOTIATION: 60,
    Stage.WON: 100,
    Stage.LOST: 0,
}
_LABELS = {
    Stage.NEW: "Nouvelle",
    Stage.QUALIFIED: "Qualifiée",
    Stage.PROPOSAL: "Proposition",
    Stage.NEGOTIATION: "Négociation",
    Stage.WON: "Gagnée",
    Stage.LOST: "Perdue",
}

OPEN_STAGES = [stage for stage in Stage if stage.is_open]
