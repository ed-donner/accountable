"""Les règles seules, sans API ni base."""

from dataclasses import replace
from datetime import date

import pytest
from app.deal_rules import DealRuleError, DealState, next_state, place, stage_change_text
from app.stages import Stage

TODAY = date(2026, 12, 23)
PLANNED = date(2027, 2, 1)
CLOSED = date(2026, 11, 5)
USUAL = {"new": 10, "qualified": 20, "proposal": 40, "negotiation": 60, "won": 100, "lost": 0}


def state(stage: Stage) -> DealState:
    if stage.is_open:
        return DealState(stage, 35, PLANNED, None)
    return DealState(stage, stage.probability, CLOSED, Stage.QUALIFIED if stage == Stage.LOST else None)


def test_usual_probabilities():
    assert {stage.value: stage.probability for stage in Stage} == USUAL


@pytest.mark.parametrize("after", Stage)
@pytest.mark.parametrize("before", Stage)
def test_every_stage_change(before, after):
    current = state(before)
    result = next_state(current, {"stage": after}, TODAY)
    if before == after:
        assert result == current
        return
    assert result.stage == after
    assert result.probability == USUAL[after]
    assert result.close_date == (current.close_date if after.is_open else TODAY)
    expected_origin = None
    if after == Stage.LOST:
        expected_origin = Stage.NEGOTIATION if before == Stage.WON else before
    assert result.lost_from_stage == expected_origin


@pytest.mark.parametrize("stage", Stage)
def test_creation(stage):
    created = next_state(None, {"stage": stage}, TODAY)
    assert created == DealState(
        stage, USUAL[stage], None if stage.is_open else TODAY, Stage.NEW if stage == Stage.LOST else None
    )


def test_creation_without_stage_is_new():
    assert next_state(None, {}, TODAY) == DealState(Stage.NEW, 10, None, None)


def test_probability_typed_with_the_stage_wins():
    assert next_state(state(Stage.NEW), {"stage": "proposal", "probability": 55}, TODAY).probability == 55


@pytest.mark.parametrize("stage", [Stage.WON, Stage.LOST])
def test_closed_probability_is_locked(stage):
    with pytest.raises(DealRuleError) as error:
        next_state(state(stage), {"probability": 50}, TODAY)
    assert error.value.field == "probability"
    assert next_state(state(stage), {"probability": USUAL[stage]}, TODAY) == state(stage)


@pytest.mark.parametrize("stage", [Stage.WON, Stage.LOST])
def test_closed_date(stage):
    past = date(2026, 12, 1)
    assert next_state(state(Stage.NEW), {"stage": stage, "close_date": past}, TODAY).close_date == past
    assert next_state(state(stage), {"close_date": TODAY}, TODAY).close_date == TODAY
    for refused in (None, date(2026, 12, 24)):
        with pytest.raises(DealRuleError) as error:
            next_state(state(stage), {"close_date": refused}, TODAY)
        assert error.value.field == "close_date"


def test_open_deal_accepts_any_date():
    current = state(Stage.NEW)
    for day in (None, date(2020, 1, 1), date(2030, 1, 1)):
        assert next_state(current, {"close_date": day}, TODAY) == replace(current, close_date=day)


def test_text():
    assert stage_change_text(Stage.PROPOSAL, Stage.NEGOTIATION) == "Passée de Proposition à Négociation"


@pytest.mark.parametrize(
    ("column", "deal", "position", "expected"),
    [
        ([], 9, 0, [9]),
        ([1, 2, 3], 9, 0, [9, 1, 2, 3]),
        ([1, 2, 3], 9, 2, [1, 2, 9, 3]),
        ([1, 2, 3], 9, 3, [1, 2, 3, 9]),
        ([1, 2, 3], 9, 99, [1, 2, 3, 9]),
        ([1, 2, 3], 1, 2, [2, 3, 1]),
        ([1, 2, 3], 1, 1, [2, 1, 3]),
        ([1, 2, 3], 3, 0, [3, 1, 2]),
        ([1, 2, 3], 2, 1, [1, 2, 3]),
    ],
)
def test_place(column, deal, position, expected):
    assert place(column, deal, position) == expected
