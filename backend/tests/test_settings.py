import pytest

from backend.settings import SettingsError, load_settings

SQLITE = "sqlite:///data/x.db"
POSTGRES = "postgresql://user:pw@host:5432/postgres"
SUPABASE = "https://abc.supabase.co"


def test_a_missing_setting_is_named():
    with pytest.raises(SettingsError, match="DATABASE_URL"):
        load_settings({"SUPABASE_URL": SUPABASE})
    with pytest.raises(SettingsError, match="SUPABASE_URL"):
        load_settings({"DATABASE_URL": SQLITE})


def test_every_missing_setting_is_named_at_once():
    with pytest.raises(SettingsError, match="DATABASE_URL, SUPABASE_URL"):
        load_settings({})


def test_the_test_key_refuses_to_start_on_postgres():
    with pytest.raises(SettingsError, match="SQLite"):
        load_settings({"DATABASE_URL": POSTGRES, "SUPABASE_URL": SUPABASE, "ACCOUNTABLE_TEST_KEY": "k"})


def test_the_test_key_starts_on_sqlite():
    env = {"DATABASE_URL": SQLITE, "SUPABASE_URL": SUPABASE, "ACCOUNTABLE_TEST_KEY": "k"}
    assert load_settings(env).test_key == "k"


def test_no_test_key_by_default():
    assert load_settings({"DATABASE_URL": POSTGRES, "SUPABASE_URL": SUPABASE}).test_key is None
