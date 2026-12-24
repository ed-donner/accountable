from datetime import datetime, timedelta, timezone

from conftest import post


def test_proposal_won_lost_reopen_and_month_correction(client, deal_payload):
    body = {**deal_payload, "stage": "Proposal", "expected_close_date": "2025-04-01"}
    deal = post(client, "deals", **body)
    url = f"/api/deals/{deal['id']}"
    initial = client.get("/api/dashboard").json()
    assert initial["totals"]["open_value_cents"] == 1_000_000
    assert initial["totals"]["expected_cents"] == 500_000
    assert initial["totals"]["stages"]["Proposal"]["value_cents"] == 1_000_000
    assert initial["totals"]["stages"]["Qualified"]["value_cents"] == 0
    assert initial["totals"]["stages"]["Negotiation"]["count"] == 0
    assert [row["month"] for row in initial["won_months"]] == [
        "2024-10", "2024-11", "2024-12", "2025-01", "2025-02", "2025-03",
    ]
    assert all(not row["value_cents"] and not row["count"] for row in initial["won_months"])

    closed = client.put(f"/api/pipeline/{deal['id']}/move", json={"stage": "Won", "position": 0})
    assert closed.is_success
    won = client.get("/api/dashboard").json()
    assert won["totals"] == closed.json()["totals"]
    assert won["totals"]["open_value_cents"] == won["totals"]["expected_cents"] == 0
    assert won["won_months"][-1] == {"month": "2025-03", "count": 1, "value_cents": 1_000_000}

    assert client.put(url, json={**body, "stage": "Won", "actual_close_date": "2024-07-30", "value": "10500.25"}).is_success
    corrected = client.get("/api/dashboard").json()
    assert corrected["won_months"][0] == {"month": "2024-07", "count": 1, "value_cents": 1_050_025}
    assert len(corrected["won_months"]) == 9
    assert corrected["won_months"][-1]["count"] == 0

    assert client.put(url, json={**body, "stage": "Lost"}).is_success
    lost = client.get("/api/dashboard").json()
    assert all(not row["count"] for row in lost["won_months"])
    assert lost["totals"]["open_value_cents"] == lost["totals"]["expected_cents"] == 0

    assert client.put(url, json=body).json()["actual_close_date"] is None
    reopened = client.get("/api/dashboard").json()
    assert reopened["totals"] == initial["totals"]
    assert reopened["won_months"] == initial["won_months"]
    assert reopened["recent"][0]["description"] == "Moved from Lost to Proposal"


def test_rounds_only_after_aggregating(client, deal_payload):
    for name in ("One", "Two", "Three"):
        post(client, "deals", **{**deal_payload, "name": name, "stage": "Proposal", "value": "0.01"})
    post(client, "deals", **{**deal_payload, "name": "Another", "stage": "Qualified", "value": "0.01"})
    totals = client.get("/api/dashboard").json()["totals"]
    assert totals["open_value_cents"] == 4
    assert totals["stages"]["Proposal"]["expected_cents"] == 2
    assert totals["stages"]["Qualified"]["expected_cents"] == 0
    assert totals["expected_cents"] == 2
    assert totals == client.get("/api/pipeline").json()["totals"]


def test_large_totals_keep_all_cents_in_json(client, deal_payload):
    for name in ("One", "Two", "Three"):
        post(client, "deals", **{**deal_payload, "name": name, "value": "90071992547409.91", "stage": "Proposal"})
    totals = client.get("/api/dashboard").json()["totals"]
    assert totals["open_value_cents"] == "27021597764222973"
    assert totals["expected_cents"] == "13510798882111487"
    assert totals == client.get("/api/pipeline").json()["totals"]


def test_month_and_follow_up_groups_at_local_midnight(client, clock, company):
    clock[0] = datetime(2025, 2, 28, 23, 59, tzinfo=timezone(timedelta(hours=-5)))
    contact = post(client, "contacts", name="Person", organization_id=company["id"])
    path = f"contacts/{contact['id']}/activities"
    ids = {}
    for name, due in [
        ("Future", "2025-03-03"), ("Today", "2025-02-28"), ("Past", "2025-02-26"),
        ("Undated", None), ("Earlier", "2025-02-25"),
    ]:
        ids[name] = post(client, path, type="Note", description=name,
                         occurred_at="2025-02-10T10:00:00Z", follow_up_date=due)["id"]
    before = client.get("/api/dashboard").json()
    assert before["today"] == "2025-02-28"
    assert before["won_months"][-1]["month"] == "2025-02"
    assert [item["id"] for item in before["upcoming"]] == [ids["Today"], ids["Future"]]
    assert [item["id"] for item in before["overdue"]] == [ids["Earlier"], ids["Past"]]

    clock[0] += timedelta(minutes=1)
    after = client.get("/api/dashboard").json()
    assert after["today"] == "2025-03-01"
    assert after["won_months"][-1]["month"] == "2025-03"
    assert [item["id"] for item in after["overdue"]] == [ids["Earlier"], ids["Past"], ids["Today"]]
    assert [item["id"] for item in after["upcoming"]] == [ids["Future"]]
    assert client.post(f"/api/activities/{ids['Past']}/complete").is_success
    assert [item["id"] for item in client.get("/api/dashboard").json()["overdue"]] == [ids["Earlier"], ids["Today"]]


def test_recent_activity_orders_occurrence_and_includes_only_ten(client, deal_payload, company):
    deal = post(client, "deals", **deal_payload)
    contact = post(client, "contacts", name="Person", organization_id=company["id"])
    for day in reversed(range(1, 13)):
        path = f"contacts/{contact['id']}" if day % 2 else f"deals/{deal['id']}"
        post(client, path + "/activities", type="Note", description=f"Day {day}",
             occurred_at=f"2025-02-{day:02d}T10:00:00+05:00")
    assert client.put(f"/api/deals/{deal['id']}", json={**deal_payload, "stage": "Qualified"}).is_success
    recent = client.get("/api/dashboard").json()["recent"]
    assert len(recent) == 10
    assert recent[0]["type"] == "Stage change"
    assert recent[0]["owner_name"] == deal["name"]
    assert [row["description"] for row in recent[1:]] == [f"Day {day}" for day in range(12, 3, -1)]
