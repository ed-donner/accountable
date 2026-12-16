from collections import Counter
from datetime import date
from itertools import pairwise

from sqlalchemy import func, select, update

from backend import db, seed
from backend.rules import STAGES, follow_up_state, is_late
from backend.seed import build_sample_data, reset

TODAY = date(2026, 12, 9)


def data(today=TODAY):
    return build_sample_data(today)


def test_organizations():
    orgs = data()["organizations"]
    assert len(orgs) == 12
    assert len({o["industry"] for o in orgs}) >= 6


def test_contacts_at_every_status_some_without_organization():
    contacts = data()["contacts"]
    assert len(contacts) == 40
    assert Counter(c["status"] for c in contacts) == {"lead": 15, "qualified": 10, "customer": 15}
    assert any(c["organization_id"] is None for c in contacts)


def test_deals_at_every_stage_with_three_or_four_late():
    deals = data()["deals"]
    assert len(deals) == 30
    assert {d["stage"] for d in deals} == set(STAGES)
    assert all(5000 <= d["value"] <= 250000 for d in deals)
    assert sum(is_late(d, TODAY) for d in deals) in (3, 4)


def test_closed_deals_fall_in_the_last_12_months():
    for today in (TODAY, date(2026, 12, 1), date(2027, 3, 31), date(2028, 2, 29)):
        window_start = date(today.year - (today.month < 12), (today.month % 12) + 1, 1)
        for d in data(today)["deals"]:
            if d["stage"] in ("won", "lost"):
                assert window_start <= d["close_date"] <= today


def test_won_deals_main_contacts_are_customers():
    sample = data()
    status = {c["id"]: c["status"] for c in sample["contacts"]}
    assert all(status[d["contact_id"]] == "customer" for d in sample["deals"] if d["stage"] == "won")


def test_activities_with_overdue_upcoming_and_done_follow_ups():
    activities = data()["activities"]
    assert len(activities) == 80
    states = Counter(follow_up_state(a, TODAY) for a in activities)
    assert states["overdue"] == 8
    assert states["upcoming"] == 8
    assert sum(a["done"] for a in activities) > 0
    assert all((a["contact_id"] is None) != (a["deal_id"] is None) for a in activities)


def test_every_history_ends_at_the_current_stage():
    sample = data()
    for deal in sample["deals"]:
        history = sorted(
            (c for c in sample["stage_changes"] if c["deal_id"] == deal["id"]), key=lambda c: c["changed_at"]
        )
        assert (history[-1]["to_stage"] if history else "new") == deal["stage"]
        for a, b in pairwise(history):
            assert a["to_stage"] == b["from_stage"]


def test_reset_replaces_changed_data(engine):
    reset(engine, TODAY)
    with engine.begin() as conn:
        conn.execute(update(db.deals).values(name="Changed"))
    reset(engine, TODAY)
    with engine.connect() as conn:
        names = conn.scalars(select(db.deals.c.name)).all()
        assert "Changed" not in names
        assert conn.scalar(select(func.count()).select_from(db.activities)) == 80


def test_sample_records_show_sample_data_as_added_and_changed():
    sample = data()
    for table in ("organizations", "contacts", "deals", "activities"):
        for row in sample[table]:
            assert row["created_by_name"] == row["updated_by_name"] == "Sample data"
            assert row["created_by_id"] is None and row["updated_by_id"] is None


POSTGRES = db.make_engine("postgresql://user:pw@db.example.co:5432/postgres")


def test_postgres_id_counters_are_moved_past_the_sample_ids():
    from sqlalchemy.dialects import postgresql

    sql = [str(s.compile(dialect=postgresql.dialect())) for s in seed.sequence_resets()]
    assert len(sql) == 5
    for statement, table in zip(sql, seed.TABLES, strict=True):
        assert "setval(pg_get_serial_sequence(%(" in statement
        assert f"max({table.name}.id)" in statement


def never_asked(question):
    raise AssertionError(f"Asked: {question}")


def fake_work(monkeypatch):
    calls = []
    monkeypatch.setattr(seed, "migrate", lambda engine: calls.append("migrate"))
    monkeypatch.setattr(seed, "reset", lambda engine, today: calls.append("reset"))
    return calls


def test_postgres_is_refused_without_confirmation_and_the_question_names_the_host(monkeypatch):
    calls = fake_work(monkeypatch)
    questions = []

    def ask(question):
        questions.append(question)
        return "no"

    assert seed.run(POSTGRES, TODAY, yes=False, ask=ask) is False
    assert "db.example.co" in questions[0]
    assert calls == []


def test_postgres_runs_when_confirmed_or_told_to_skip_the_question(monkeypatch):
    calls = fake_work(monkeypatch)
    assert seed.run(POSTGRES, TODAY, yes=False, ask=lambda q: "yes") is True
    assert seed.run(POSTGRES, TODAY, yes=True, ask=never_asked) is True
    assert calls == ["migrate", "reset"] * 2


def test_sqlite_migrates_and_runs_without_a_question(tmp_path):
    engine = db.make_engine(tmp_path / "fresh.db")
    assert seed.run(engine, TODAY, yes=False, ask=never_asked) is True
    assert seed.is_empty(engine) is False
