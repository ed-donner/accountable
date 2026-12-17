"""Settings read from the environment (a `.env` file loaded by `uv run --env-file`)."""

import os
from collections.abc import Mapping
from dataclasses import dataclass

from sqlalchemy.engine import make_url


class SettingsError(Exception):
    """A setting is missing or unsafe, so the app must not start."""


REQUIRED = ("DATABASE_URL", "SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY")


@dataclass(frozen=True)
class Settings:
    database_url: str
    supabase_url: str
    test_key: str | None = None


def load_settings(env: Mapping[str, str] | None = None) -> Settings:
    """Read the settings, naming every missing one. The test key needs a SQLite database."""
    env = os.environ if env is None else env
    missing = [name for name in REQUIRED if not env.get(name)]
    if missing:
        raise SettingsError(f"Missing settings: {', '.join(missing)}. See .env.example.")
    settings = Settings(env["DATABASE_URL"], env["SUPABASE_URL"], env.get("ACCOUNTABLE_TEST_KEY") or None)
    if settings.test_key and make_url(settings.database_url).get_backend_name() != "sqlite":
        raise SettingsError("ACCOUNTABLE_TEST_KEY is allowed only with a SQLite DATABASE_URL.")
    return settings
