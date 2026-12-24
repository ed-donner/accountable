import io

import pytest
from app import sample_data, schema, seed
from app.config import Settings
from app.db import Database
from app.main import create_app
from conftest import NOW, TODAY
from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError


@pytest.fixture
def start(settings: Settings):
    """Démarre l'application sur la même base, comme `npm run dev`."""
    return lambda: TestClient(create_app(settings), base_url="http://127.0.0.1:8000")


def names(client):
    return [organization["name"] for organization in client.get("/api/organizations").json()]


@pytest.mark.parametrize(
    "values",
    [
        {"name": "  "},
        {"name": "x" * 201},
        {"stage": "vip"},
        {"value_cents": -1},
        {"value_cents": 100_000_000_000},
        {"probability": 101},
        {"position": -1},
        {"stage": "won", "probability": 50},
        {"stage": "won", "close_date": None},
        {"stage": "lost", "lost_from_stage": None},
        {"lost_from_stage": "new"},
        {"organization_id": 99},
        {"contact_id": 99},
    ],
)
def test_deal_constraints(insert, values):
    with pytest.raises(IntegrityError):
        insert.deal(**values)


def test_largest_value(insert):
    insert.deal(value_cents=99_999_999_999)


@pytest.mark.parametrize(
    "values",
    [
        {},
        {"contact_id": 1, "deal_id": 1},
        {"contact_id": 99},
        {"contact_id": 1, "type": "sms"},
        {"contact_id": 1, "description": " "},
        {"contact_id": 1, "done": True},
        {"contact_id": 1, "type": "stage_change"},
        {"deal_id": 1, "type": "stage_change", "follow_up_date": TODAY},
    ],
)
def test_activity_constraints(insert, values):
    assert (insert.contact(), insert.deal()) == (1, 1)
    with pytest.raises(IntegrityError):
        insert.activity(**values)


def test_contact_status_constraint(insert):
    with pytest.raises(IntegrityError):
        insert.contact(status="vip")


def test_ids_are_never_reused(insert, client):
    first = insert.organization()
    client.delete(f"/api/organizations/{first}")
    assert insert.organization() != first


def test_first_start_adds_the_sample_data(start, settings):
    assert not settings.database.exists()
    with start() as client:
        assert len(names(client)) == 6
        assert len(client.get("/api/contacts").json()) == 15
        assert len(client.get("/api/deals").json()) == 14
    assert [file.name for file in settings.database.parent.iterdir()] == ["test.db"]


def test_changes_survive_a_restart(start):
    with start() as client:
        client.post("/api/organizations", json={"name": "Ajoutée"})
        client.delete("/api/organizations/1")
    with start() as client:
        after = names(client)
    assert "Ajoutée" in after
    assert "Maison Solène" not in after


def test_an_emptied_database_stays_empty(start):
    with start() as client:
        for kind in ("organizations", "contacts", "deals"):
            for record in client.get(f"/api/{kind}").json():
                assert client.delete(f"/api/{kind}/{record['id']}").status_code == 204
    with start() as client:
        assert [client.get(f"/api/{kind}").json() for kind in ("organizations", "contacts", "deals")] == [[], [], []]


def test_an_interrupted_creation_starts_again(settings, monkeypatch, start):
    with monkeypatch.context() as patch:
        patch.setattr(sample_data, "build", lambda _now: 1 / 0)
        with pytest.raises(ZeroDivisionError):
            seed.create_database(settings.database)
    assert not settings.database.exists()
    with start() as client:
        assert len(names(client)) == 6


@pytest.fixture
def command(settings, monkeypatch):
    """`npm run seed`, avec une réponse tapée au clavier."""
    monkeypatch.setenv("ACCOUNTABLE_DB", str(settings.database))

    def run(*arguments, typed=""):
        monkeypatch.setattr("sys.stdin", io.StringIO(typed))
        return seed.main(list(arguments))

    return run


@pytest.mark.parametrize("typed", ["", "\n", "non\n", "o\n"])
def test_reset_needs_confirmation(command, start, typed):
    with start() as client:
        client.post("/api/organizations", json={"name": "Ajoutée"})
        assert command(typed=typed) == 1
        assert "Ajoutée" in names(client)


@pytest.mark.parametrize("arguments", [{"typed": "oui\n"}, {"typed": " OUI \n"}, {"yes": True}])
def test_reset_while_the_application_runs(command, start, arguments):
    with start() as client:
        initial = [client.get(f"/api/{kind}").json() for kind in ("organizations", "contacts", "deals")]
        client.post("/api/organizations", json={"name": "Ajoutée"})
        client.delete("/api/deals/1")
        client.patch("/api/contacts/1", json={"name": "Autre"})
        flags = ["--yes"] if arguments.pop("yes", False) else []
        assert command(*flags, **arguments) == 0
        assert [client.get(f"/api/{kind}").json() for kind in ("organizations", "contacts", "deals")] == initial


def test_reset_creates_a_missing_database(command, settings):
    assert command("--yes") == 0
    database = Database(settings.database)
    with database.read() as conn:
        assert conn.scalar(select(func.count()).select_from(schema.activities)) == 30
        latest = conn.scalar(select(func.max(schema.activities.c.occurred_at)))
        assert latest is not None and latest <= NOW
    database.close()


def test_a_failed_reset_changes_nothing(command, start, monkeypatch):
    with start() as client:
        client.post("/api/organizations", json={"name": "Ajoutée"})
        monkeypatch.setattr(sample_data, "build", lambda _now: 1 / 0)
        with pytest.raises(ZeroDivisionError):
            command("--yes")
        assert "Ajoutée" in names(client)
