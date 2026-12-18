from datetime import date, timedelta

import pytest

from backend.rules import (
    DEFAULT_PROBABILITY,
    follow_up_state,
    furthest_funnel_index,
    is_late,
    stage_change_effects,
)

TODAY = date(2026, 6, 15)
DAY = timedelta(days=1)


@pytest.mark.parametrize(
    "stage,probability",
    [("new", 10), ("qualified", 25), ("proposal", 50), ("negotiation", 75), ("won", 100), ("lost", 0)],
)
def test_usual_probability(stage, probability):
    assert DEFAULT_PROBABILITY[stage] == probability


def test_late_when_open_and_close_date_was_yesterday():
    assert is_late({"stage": "proposal", "close_date": TODAY - DAY}, TODAY)


def test_not_late_when_close_date_is_today():
    assert not is_late({"stage": "proposal", "close_date": TODAY}, TODAY)


@pytest.mark.parametrize("stage", ["won", "lost"])
def test_closed_deals_are_never_late(stage):
    assert not is_late({"stage": stage, "close_date": TODAY - 100 * DAY}, TODAY)


@pytest.mark.parametrize(
    "due,state",
    [
        (TODAY - DAY, "overdue"),
        (TODAY, "upcoming"),
        (TODAY + 7 * DAY, "upcoming"),
        (TODAY + 8 * DAY, None),
    ],
)
def test_follow_up_state(due, state):
    assert follow_up_state({"follow_up_date": due, "done": False}, TODAY) == state


def test_done_follow_up_is_neither():
    assert follow_up_state({"follow_up_date": TODAY - DAY, "done": True}, TODAY) is None


def test_no_follow_up_date_is_neither():
    assert follow_up_state({"follow_up_date": None, "done": False}, TODAY) is None


def test_same_stage_has_no_effects():
    assert stage_change_effects("proposal", "proposal", TODAY) == {}


def test_open_stage_change_resets_probability_only():
    assert stage_change_effects("new", "proposal", TODAY) == {"probability": 50, "make_customer": False}


def test_won_closes_today_and_makes_customer():
    assert stage_change_effects("negotiation", "won", TODAY) == {
        "probability": 100,
        "make_customer": True,
        "close_date": TODAY,
    }


def test_lost_closes_today():
    assert stage_change_effects("proposal", "lost", TODAY) == {
        "probability": 0,
        "make_customer": False,
        "close_date": TODAY,
    }


def test_reopening_keeps_close_date():
    assert "close_date" not in stage_change_effects("won", "qualified", TODAY)


def test_furthest_funnel_stage_ignores_lost():
    assert furthest_funnel_index(["new", "qualified", "proposal", "lost"]) == 2
