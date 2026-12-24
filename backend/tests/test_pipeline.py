from datetime import datetime, timedelta, timezone

import pytest

from backend import deals as feature

from conftest import post


def stage_cards(board, stage):
    return [(row["name"], row["position"]) for row in board["deals"] if row["stage"] == stage]


def test_ordering_start_middle_end_and_empty_destination(client, deal_payload):
    first, second, third = [
        post(client, "deals", **{**deal_payload, "name": name}) for name in ("First", "Second", "Third")
    ]
    for name in ("Existing A", "Existing B"):
        post(client, "deals", **{**deal_payload, "name": name, "stage": "Proposal"})

    def move(deal, stage, position):
        response = client.put(f"/api/pipeline/{deal['id']}/move", json={"stage": stage, "position": position})
        assert response.status_code == 200, response.text
        return response.json()

    assert stage_cards(move(third, "New", 0), "New") == [("Third", 0), ("First", 1), ("Second", 2)]
    assert stage_cards(move(second, "New", 1), "New") == [("Third", 0), ("Second", 1), ("First", 2)]
    assert stage_cards(move(third, "New", 2), "New") == [("Second", 0), ("First", 1), ("Third", 2)]
    assert client.get(f"/api/deals/{third['id']}/activities").json() == []
    result = move(first, "Proposal", 0)
    assert stage_cards(result, "New") == [("Second", 0), ("Third", 1)]
    assert stage_cards(result, "Proposal") == [("First", 0), ("Existing A", 1), ("Existing B", 2)]
    assert stage_cards(move(second, "Proposal", 2), "Proposal") == [
        ("First", 0), ("Existing A", 1), ("Second", 2), ("Existing B", 3),
    ]
    assert stage_cards(move(third, "Proposal", 4), "Proposal")[-1] == ("Third", 4)
    assert stage_cards(move(third, "Negotiation", 0), "Negotiation") == [("Third", 0)]
    assert stage_cards(client.get("/api/pipeline").json(), "New") == []
    history = client.get(f"/api/deals/{third['id']}/activities").json()
    assert [(row["from_stage"], row["to_stage"]) for row in history] == [("Proposal", "Negotiation"), ("New", "Proposal")]


def test_reorder_leaves_fields_and_close_uses_local_date(client, deal_payload, clock):
    body = {**deal_payload, "stage": "Proposal", "expected_close_date": "2025-02-27"}
    deal = post(client, "deals", **body)
    url = f"/api/deals/{deal['id']}"
    custom = client.put(url, json={**body, "probability": "28.25"}).json()
    move_url = f"/api/pipeline/{deal['id']}/move"
    assert client.put(move_url, json={"stage": "Proposal", "position": 0}).json()["deals"] == [custom]
    assert client.put(move_url, json={"stage": "Lost", "position": 10}).status_code == 422
    clock[0] = datetime(2025, 2, 28, 23, 59, tzinfo=timezone(timedelta(hours=-5)))
    won = client.put(move_url, json={"stage": "Won", "position": 0}).json()["deals"][0]
    assert won["actual_close_date"] == "2025-02-28"
    assert won["expected_close_date"] == "2025-02-27"
    assert won["probability_bps"] == 10000
    clock[0] += timedelta(minutes=1)
    lost = client.put(move_url, json={"stage": "Lost", "position": 0}).json()["deals"][0]
    assert lost["actual_close_date"] == "2025-02-28"
    assert lost["probability_bps"] == 0
    reopened = client.put(move_url, json={"stage": "New", "position": 0}).json()["deals"][0]
    assert reopened["actual_close_date"] is None
    assert reopened["expected_close_date"] == "2025-02-27"
    assert reopened["probability_bps"] == 1000


def test_failed_move_rolls_back_both_columns_and_history(client, deal_payload, monkeypatch):
    existing = post(client, "deals", **deal_payload)
    moving = post(client, "deals", **{**deal_payload, "name": "Moving"})
    before = client.get("/api/pipeline").json()
    original = feature.stage_history

    def fail_after_history(connection, deal, stage, now):
        original(connection, deal, stage, now)
        raise RuntimeError("Could not save the move")

    monkeypatch.setattr(feature, "stage_history", fail_after_history)
    with pytest.raises(RuntimeError, match="Could not save the move"):
        client.put(f"/api/pipeline/{existing['id']}/move", json={"stage": "Proposal", "position": 0})
    assert client.get("/api/pipeline").json() == before
    assert client.get(f"/api/deals/{moving['id']}/activities").json() == []
    assert client.get(f"/api/deals/{existing['id']}/activities").json() == []
