from datetime import timedelta
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select

from backend import db
from backend.main import create_app
from backend.tests.conftest import TODAY, ok
from backend.tests.tokens import TEST_KEY, bearer, make_token


@pytest.fixture
def org(make_org):
    return make_org("Acme")


def column(client, stage):
    deals = [d for d in ok(client.get("/api/deals")) if d["stage"] == stage]
    return [d["name"] for d in sorted(deals, key=lambda d: d["position"])]


def history(client, deal_id):
    return [e for e in ok(client.get(f"/api/deals/{deal_id}/timeline")) if e["kind"] == "stage_change"]


def put(client, deal, **changes):
    body = {
        k: deal[k] for k in ("name", "organization_id", "contact_id", "stage", "value", "probability", "close_date")
    }
    return ok(client.put(f"/api/deals/{deal['id']}", json=body | changes))


# Creating


def test_create_without_organization_is_refused(client):
    response = client.post("/api/deals", json={"name": "Orphan", "value": 100})
    assert response.status_code == 400
    assert "Organization" in response.json()["detail"]


def test_create_with_a_huge_value_is_refused(client, org):
    response = client.post("/api/deals", json={"name": "Huge", "organization_id": org["id"], "value": 10**20})
    assert response.status_code == 400
    assert "Value" in response.json()["detail"]


def test_create_without_main_contact(make_deal):
    assert make_deal()["contact_id"] is None


def test_create_takes_the_stage_probability_and_a_default_close_date(make_deal, org):
    deal = make_deal(organization_id=org["id"], stage="proposal")
    assert deal["probability"] == 50
    assert deal["close_date"] == str(TODAY + timedelta(days=30))


def test_create_records_no_stage_change(client, make_deal, org):
    deal = make_deal(organization_id=org["id"], stage="negotiation")
    assert history(client, deal["id"]) == []


def test_new_deal_goes_to_the_top(client, make_deal, org):
    for name in ("A", "B", "C"):
        make_deal(name, organization_id=org["id"])
    assert column(client, "new") == ["C", "B", "A"]


# Changing stage by PUT


def test_stage_change_is_recorded(client, make_deal, org):
    deal = make_deal(organization_id=org["id"])
    put(client, deal, stage="qualified")
    [change] = history(client, deal["id"])
    assert (change["from_stage"], change["to_stage"]) == ("new", "qualified")


def test_stage_change_resets_hand_set_probability(client, make_deal, org):
    deal = make_deal(organization_id=org["id"], probability=40)
    assert put(client, deal, stage="proposal", probability=40)["probability"] == 50


@pytest.mark.parametrize("stage", ["won", "lost"])
def test_closing_sets_close_date_to_today(client, make_deal, org, stage):
    deal = make_deal(organization_id=org["id"], close_date="2026-09-01")
    assert put(client, deal, stage=stage)["close_date"] == str(TODAY)


def test_winning_makes_the_main_contact_a_customer(client, make_deal, make_contact, org):
    contact = make_contact(status="lead")
    deal = make_deal(organization_id=org["id"], contact_id=contact["id"])
    put(client, deal, stage="won")
    assert ok(client.get(f"/api/contacts/{contact['id']}"))["status"] == "customer"


def test_hand_set_probability_is_kept_without_stage_change(client, make_deal, org):
    deal = make_deal(organization_id=org["id"])
    assert put(client, deal, probability=33)["probability"] == 33


def test_reopening_a_won_deal(client, make_deal, make_contact, org):
    contact = make_contact()
    deal = make_deal(organization_id=org["id"], contact_id=contact["id"])
    won = put(client, deal, stage="won")
    reopened = put(client, won, stage="qualified")
    assert reopened["probability"] == 25
    assert reopened["close_date"] == str(TODAY)
    assert ok(client.get(f"/api/contacts/{contact['id']}"))["status"] == "customer"


# Moving on the board


@pytest.fixture
def board(client, make_deal, org):
    """Qualified: Q1 Q2 Q3, Proposal: P1 P2 P3, top to bottom."""
    ids = {}
    for name in ("Q3", "Q2", "Q1"):
        ids[name] = make_deal(name, organization_id=org["id"], stage="qualified")["id"]
    for name in ("P3", "P2", "P1"):
        ids[name] = make_deal(name, organization_id=org["id"], stage="proposal")["id"]
    return ids


def move(client, deal_id, stage, position):
    return ok(client.post(f"/api/deals/{deal_id}/move", json={"stage": stage, "position": position}))


def positions(client, stage):
    return [
        d["position"]
        for d in sorted((d for d in ok(client.get("/api/deals")) if d["stage"] == stage), key=lambda d: d["position"])
    ]


@pytest.mark.parametrize(
    "position,expected",
    [(0, ["Q2", "P1", "P2", "P3"]), (2, ["P1", "P2", "Q2", "P3"]), (3, ["P1", "P2", "P3", "Q2"])],
)
def test_move_to_another_column(client, board, position, expected):
    deal = move(client, board["Q2"], "proposal", position)
    assert deal["stage"] == "proposal" and deal["probability"] == 50
    assert column(client, "proposal") == expected
    assert column(client, "qualified") == ["Q1", "Q3"]
    assert positions(client, "proposal") == [0, 1, 2, 3]
    assert positions(client, "qualified") == [0, 1]


def test_move_down_within_a_column(client, board):
    move(client, board["Q1"], "qualified", 2)
    assert column(client, "qualified") == ["Q2", "Q3", "Q1"]
    assert history(client, board["Q1"]) == []


def test_move_up_within_a_column(client, board):
    move(client, board["Q3"], "qualified", 0)
    assert column(client, "qualified") == ["Q3", "Q1", "Q2"]


def test_move_into_an_empty_column(client, board):
    move(client, board["P2"], "negotiation", 0)
    assert column(client, "negotiation") == ["P2"]
    assert column(client, "proposal") == ["P1", "P3"]


def test_move_order_survives_a_fresh_read(client, board, engine):
    move(client, board["P3"], "proposal", 0)
    fresh = db.make_engine(Path(engine.url.database))
    with TestClient(
        create_app(fresh, load_sample_data=False, test_key=TEST_KEY), headers=bearer(make_token())
    ) as other:
        assert column(other, "proposal") == ["P3", "P1", "P2"]


# Listing and deleting


def test_list_has_expected_revenue_and_late_flag(make_deal, client, org):
    make_deal(
        "Late one", organization_id=org["id"], value=20000, stage="qualified", close_date=str(TODAY - timedelta(days=4))
    )
    make_deal("Closed late", organization_id=org["id"], stage="won", close_date=str(TODAY - timedelta(days=4)))
    deals = {d["name"]: d for d in ok(client.get("/api/deals"))}
    assert deals["Late one"]["expected_revenue"] == 5000
    assert deals["Late one"]["late"] and deals["Late one"]["days_late"] == 4
    assert not deals["Closed late"]["late"]


def test_delete_removes_activities_and_stage_changes(client, make_deal, make_activity, org, engine):
    deal = make_deal(organization_id=org["id"])
    put(client, deal, stage="qualified")
    make_activity(deal_id=deal["id"])
    assert ok(client.get(f"/api/deals/{deal['id']}"))["activity_count"] == 1
    ok(client.delete(f"/api/deals/{deal['id']}"), 204)
    assert client.get(f"/api/deals/{deal['id']}").status_code == 404
    with engine.connect() as conn:
        assert conn.scalar(select(func.count()).select_from(db.activities)) == 0
        assert conn.scalar(select(func.count()).select_from(db.stage_changes)) == 0
