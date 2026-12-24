"""Connexion à la base SQLite."""

import threading
from collections.abc import Generator
from contextlib import contextmanager
from pathlib import Path
from typing import Annotated

from fastapi import Depends, Request
from sqlalchemy import Connection, create_engine, event


class Database:
    def __init__(self, path: Path):
        self.engine = create_engine(f"sqlite:///{path}")
        # Une seule écriture à la fois : chacune lit des places de cartes avant de les renuméroter.
        self._write_lock = threading.Lock()

        @event.listens_for(self.engine, "connect")
        def enforce_links(connection, _record):
            # Seule exception à « pas de SQL brut » (spec 2.4).
            connection.execute("PRAGMA foreign_keys=ON")

    @contextmanager
    def read(self) -> Generator[Connection]:
        with self.engine.connect() as connection:
            yield connection

    @contextmanager
    def write(self) -> Generator[Connection]:
        """Tout ce qui est écrit dans ce bloc est enregistré ensemble, ou pas du tout."""
        with self._write_lock, self.engine.begin() as connection:
            yield connection

    def close(self) -> None:
        self.engine.dispose()


def _get_database(request: Request) -> Database:
    return request.app.state.database


Db = Annotated[Database, Depends(_get_database)]
