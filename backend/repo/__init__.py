"""Database queries and writes, one module per record."""

from sqlalchemy import Connection, Table, select

from backend.errors import NotFoundError, RuleError


def get_row(conn: Connection, table: Table, record_id: int, label: str) -> dict:
    """The row with this id, or NotFoundError."""
    row = conn.execute(select(table).where(table.c.id == record_id)).mappings().first()
    if row is None:
        raise NotFoundError(f"That {label} doesn't exist.")
    return dict(row)


def require(conn: Connection, table: Table, record_id: int | None, label: str) -> None:
    """Refuse a link to a record that doesn't exist."""
    if record_id is not None and conn.scalar(select(table.c.id).where(table.c.id == record_id)) is None:
        raise RuleError(f"That {label} doesn't exist.")


def plural(count: int, word: str) -> str:
    return f"{count} {word}" if count == 1 else f"{count} {word}s"
