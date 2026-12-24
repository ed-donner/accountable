import pytest

USUAL = {"new": 10, "qualified": 20, "proposal": 40, "negotiation": 60, "won": 100, "lost": 0}


@pytest.fixture
def deal(client):
    """Une affaire créée par l'API, et de quoi la modifier."""

    class Deal:
        def __init__(self, **fields):
            response = client.post("/api/deals", json={"name": "Entrepôt", **fields})
            assert response.status_code == 201, response.text
            self.data = response.json()
            self.url = f"/api/deals/{self.data['id']}"

        def patch(self, **fields):
            response = client.patch(self.url, json=fields)
            assert response.status_code == 200, response.text
            return response.json()

    return Deal


def test_create_and_read(client, insert, deal):
    novalys, camille = insert.organization(), insert.contact()
    created = deal(organization_id=novalys, contact_id=camille, value="1 234,56", close_date="2027-02-01").data
    assert created == {
        "id": created["id"],
        "name": "Entrepôt",
        "stage": "new",
        "value_cents": 123456,
        "probability": 10,
        "close_date": "2027-02-01",
        "position": 0,
        "lost_from_stage": None,
        "organization": {"id": novalys, "name": "Novalys"},
        "contact": {"id": camille, "name": "Camille Roy"},
        "activity_count": 0,
        "is_overdue": False,
        "activities": [],
    }
    assert client.get(f"/api/deals/{created['id']}").json() == created
    [listed] = client.get("/api/deals").json()
    assert listed == {key: value for key, value in created.items() if key != "activities"}


def test_defaults(deal):
    created = deal().data
    assert (created["stage"], created["value_cents"], created["close_date"]) == ("new", 0, None)
    assert (created["organization"], created["contact"]) == (None, None)


@pytest.mark.parametrize("stage", USUAL)
def test_creation_at_each_stage(deal, stage):
    created = deal(stage=stage).data
    assert created["probability"] == USUAL[stage]
    assert created["close_date"] == ("2026-12-23" if stage in ("won", "lost") else None)
    assert created["lost_from_stage"] == ("new" if stage == "lost" else None)
    assert created["activities"] == []


def test_typed_probability_is_kept_until_the_stage_changes(deal):
    entrepot = deal(probability=35)
    assert entrepot.data["probability"] == 35
    assert entrepot.patch(name="Autre", stage="new")["probability"] == 35
    assert entrepot.patch(stage="qualified")["probability"] == 20
    assert entrepot.patch(probability="45")["probability"] == 45
    assert entrepot.patch(stage="proposal", probability=50)["probability"] == 50


def test_update_changes_only_what_is_sent(client, insert, deal):
    entrepot = deal(value="100", organization_id=insert.organization())
    updated = entrepot.patch(name="Autre")
    assert updated == {**entrepot.data, "name": "Autre"}
    assert entrepot.patch(organization_id=None)["organization"] is None


def test_closing_sets_today_and_can_be_corrected(deal):
    entrepot = deal(close_date="2027-02-01")
    assert entrepot.patch(stage="won")["close_date"] == "2026-12-23"
    assert entrepot.patch(close_date="2026-12-01")["close_date"] == "2026-12-01"
    assert entrepot.patch(name="Autre")["close_date"] == "2026-12-01"


@pytest.mark.parametrize("close_date", ["2026-12-24", None])
def test_closed_deal_refuses_future_or_missing_date(client, deal, close_date):
    url = deal(stage="won").url
    response = client.patch(url, json={"close_date": close_date})
    assert response.status_code == 422
    assert response.json() == {"errors": {"close_date": "Indiquez une date de conclusion, au plus tard aujourd'hui."}}


def test_reopening_keeps_the_date(deal, set_now):
    from datetime import datetime

    entrepot = deal(stage="won")
    reopened = entrepot.patch(stage="negotiation")
    assert (reopened["close_date"], reopened["probability"], reopened["is_overdue"]) == ("2026-12-23", 60, False)
    set_now(datetime(2026, 12, 24, 8, 0))
    assert entrepot.patch()["is_overdue"] is True


def test_lost_from_stage(deal):
    entrepot = deal(stage="proposal")
    assert entrepot.patch(stage="lost")["lost_from_stage"] == "proposal"
    assert entrepot.patch(name="Autre")["lost_from_stage"] == "proposal"
    assert entrepot.patch(stage="won")["lost_from_stage"] is None
    assert entrepot.patch(stage="lost")["lost_from_stage"] == "negotiation"


@pytest.mark.parametrize(
    ("close_date", "stage", "overdue"),
    [
        ("2026-12-22", "new", True),
        ("2026-12-23", "new", False),
        ("2026-12-24", "new", False),
        (None, "new", False),
        ("2026-12-22", "won", False),
        ("2026-12-22", "lost", False),
    ],
)
def test_overdue(client, deal, close_date, stage, overdue):
    assert deal(stage=stage, close_date=close_date).data["is_overdue"] is overdue
    assert client.get("/api/deals").json()[0]["is_overdue"] is overdue


@pytest.mark.parametrize(
    ("field", "message"),
    [("organization_id", "Cette organisation n'existe plus."), ("contact_id", "Ce contact n'existe plus.")],
)
def test_unknown_links_are_refused(client, deal, field, message):
    for response in (
        client.post("/api/deals", json={"name": "X", field: 99}),
        client.patch(deal().url, json={field: 99}),
    ):
        assert response.status_code == 422
        assert response.json() == {"errors": {field: message}}


def test_delete_removes_the_deal_and_its_activities(client, insert, db):
    camille = insert.contact()
    first, second = insert.deal(contact_id=camille), insert.deal("Autre", position=1)
    insert.activity("De l'affaire", deal_id=first)
    insert.activity("Du contact", contact_id=camille)
    assert client.delete(f"/api/deals/{first}").status_code == 204
    assert [(d["id"], d["position"]) for d in client.get("/api/deals").json()] == [(second, 0)]
    page = client.get(f"/api/contacts/{camille}").json()
    assert [a["description"] for a in page["activities"]] == ["Du contact"]
    assert client.delete(f"/api/deals/{first}").status_code == 404
