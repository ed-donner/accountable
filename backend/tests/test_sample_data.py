from collections import Counter
from datetime import datetime

import pytest
from app import sample_data
from app.schema import metadata
from app.stages import Stage
from app.validation import ContactCreate, OrganizationCreate

DELICATE = [
    datetime(2026, 12, 23, 10, 30),
    datetime(2026, 12, 1, 0, 0),  # un 1er du mois, à minuit
    datetime(2026, 12, 31, 23, 59),
    datetime(2028, 2, 29, 8, 0),
    datetime(2027, 1, 1, 7, 0),
    datetime(2026, 3, 31, 12, 0),
]


@pytest.fixture(params=DELICATE, ids=lambda moment: moment.isoformat())
def now(request):
    return request.param


@pytest.fixture
def data(now):
    return sample_data.build(now)


def months_ago(now, day):
    return (now.year - day.year) * 12 + now.month - day.month


def test_counts(data):
    assert {table: len(rows) for table, rows in data.items()} == {
        "organizations": 6,
        "contacts": 15,
        "deals": 14,
        "activities": 30,
    }
    assert Counter(deal["stage"] for deal in data["deals"]) == {
        Stage.NEW: 2,
        Stage.QUALIFIED: 2,
        Stage.PROPOSAL: 2,
        Stage.NEGOTIATION: 1,
        Stage.WON: 5,
        Stage.LOST: 2,
    }


def test_variety(data):
    assert {contact["status"] for contact in data["contacts"]} == {"lead", "qualified", "customer"}
    assert {a["type"] for a in data["activities"]} == {"note", "call", "email", "stage_change"}
    assert len({organization["industry"] for organization in data["organizations"]}) == 6


def test_two_open_deals_are_overdue(data, now):
    overdue = [d for d in data["deals"] if d["stage"].is_open and d["close_date"] < now.date()]
    assert len(overdue) == 2


def test_closed_deals_are_inside_the_six_months(data, now):
    closed = [deal for deal in data["deals"] if not deal["stage"].is_open]
    assert all(deal["close_date"] <= now.date() for deal in closed)
    won = Counter(months_ago(now, deal["close_date"]) for deal in closed if deal["stage"] == Stage.WON)
    assert won == {0: 2, 2: 1, 3: 1, 5: 1}
    assert all(0 <= months_ago(now, deal["close_date"]) <= 5 for deal in closed)


def test_nothing_happens_in_the_future(data, now):
    assert all(activity["occurred_at"] <= now for activity in data["activities"])


def test_follow_ups(data, now):
    states = Counter(
        "done" if a["done"] else "overdue" if a["follow_up_date"] < now.date() else "upcoming"
        for a in data["activities"]
        if a["follow_up_date"]
    )
    assert states == {"done": 3, "overdue": 2, "upcoming": 5}


def test_stage_changes_match_the_deals(data):
    for deal in data["deals"]:
        changes = [a for a in data["activities"] if a["deal_id"] == deal["id"] and a["type"] == "stage_change"]
        if deal["stage"].is_open and not changes:
            continue
        [change] = changes
        before, after = change["description"].removeprefix("Passée de ").split(" à ")
        assert after == deal["stage"].label
        if not deal["stage"].is_open:
            assert change["occurred_at"].date() == deal["close_date"]
        if deal["stage"] == Stage.LOST:
            assert before == deal["lost_from_stage"].label


def test_data_passes_the_rules_of_the_api_and_of_the_database(data, db):
    for row in data["organizations"]:
        assert OrganizationCreate(**{k: v for k, v in row.items() if k != "id"}).website == row["website"]
    for row in data["contacts"]:
        ContactCreate(**{k: v for k, v in row.items() if k != "id"})
    with db.write() as conn:
        for table in metadata.sorted_tables:
            conn.execute(table.insert(), data[table.name])


def test_people_and_companies_are_fictional(data):
    assert all(".example" in o["website"] for o in data["organizations"])
    assert all(c["email"].endswith(".example") for c in data["contacts"])
