"""Création de la base au premier démarrage, et réinitialisation par `npm run seed`."""

import os
import sys
from pathlib import Path

from sqlalchemy import Connection

from . import clock, sample_data
from .config import load_settings
from .db import Database
from .schema import metadata


def _fill(conn: Connection) -> None:
    rows = sample_data.build(clock.now())
    for table in metadata.sorted_tables:  # les tables liées après celles dont elles dépendent
        conn.execute(table.insert(), rows[table.name])


def create_database(path: Path) -> None:
    """Crée la base avec les données d'exemple. Ne touche pas à une base qui existe, même vide."""
    if path.exists():
        return
    path.parent.mkdir(parents=True, exist_ok=True)
    # Le fichier ne prend son nom définitif qu'une fois complet : une interruption ne laisse rien.
    unfinished = path.with_name(f"{path.name}.tmp")
    unfinished.unlink(missing_ok=True)
    database = Database(unfinished)
    try:
        with database.write() as conn:
            metadata.create_all(conn)
            _fill(conn)
    finally:
        database.close()
    os.replace(unfinished, path)


def reset_database(path: Path) -> None:
    """Remet les données d'exemple. Le fichier reste en place, car l'application peut être ouverte."""
    if not path.exists():
        create_database(path)
        return
    database = Database(path)
    try:
        with database.write() as conn:
            metadata.create_all(conn)
            for table in reversed(metadata.sorted_tables):
                conn.execute(table.delete())
            _fill(conn)
    finally:
        database.close()


def main(arguments: list[str]) -> int:
    path = load_settings().database
    if "--yes" not in arguments:
        print("Toutes vos données seront effacées et remplacées par les données d'exemple.")
        try:
            answer = input("Tapez « oui » pour continuer : ")
        except EOFError:
            answer = ""
        if answer.strip().lower() != "oui":
            print("Annulé. Vos données n'ont pas changé.")
            return 1
    reset_database(path)
    print("Les données d'exemple sont en place. Si Accountable est ouvert, rafraîchissez la page.")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
