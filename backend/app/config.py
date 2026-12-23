"""Réglages, modifiables par variables d'environnement."""

import os
from dataclasses import dataclass
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
USER_DATABASE = ROOT / "data" / "accountable.db"


@dataclass(frozen=True)
class Settings:
    database: Path
    api_port: int
    web_port: int

    @property
    def allowed_origins(self) -> frozenset[str]:
        """Les seules pages autorisées à écrire : l'interface d'Accountable."""
        return frozenset(
            f"http://{host}:{port}"
            for host in ("127.0.0.1", "localhost")
            for port in (self.web_port, self.api_port)
        )


def load_settings() -> Settings:
    return Settings(
        database=Path(os.environ.get("ACCOUNTABLE_DB") or USER_DATABASE).resolve(),
        api_port=int(os.environ.get("ACCOUNTABLE_API_PORT", "8000")),
        web_port=int(os.environ.get("ACCOUNTABLE_WEB_PORT", "5173")),
    )
