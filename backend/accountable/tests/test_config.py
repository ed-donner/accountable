import datetime as dt

from accountable import config


def test_db_path_comes_from_environment(monkeypatch, tmp_path):
    monkeypatch.setenv("ACCOUNTABLE_DB", str(tmp_path / "x.db"))
    assert config.db_path() == (tmp_path / "x.db").resolve()


def test_db_path_default(monkeypatch):
    monkeypatch.delenv("ACCOUNTABLE_DB", raising=False)
    assert config.db_path().name == "accountable.db"
    assert config.db_path().parent.name == "data"


def test_today_can_be_frozen():
    config.freeze(dt.date(2026, 3, 1))
    assert config.today() == dt.date(2026, 3, 1)
    config.freeze(None)
    assert config.today() == dt.date.today()
