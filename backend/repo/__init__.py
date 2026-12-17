"""Database queries and writes, one module per record."""

from sqlalchemy import Connection, Table, select

from backend.auth import CurrentUser
from backend.errors import NotFoundError, RuleError


def get_row(conn: Connection, table: Table, record_id: int, label: str) -> dict:
    """The row with this id, or NotFoundError."""
    row = conn.execute(select(table).where(table.c.id == record_id)).mappings().first()
    if row is None:
        raise NotFoundError(f"That {label} doesn't exist.", code="not_found", values={"record": label})
    return dict(row)


def require(conn: Connection, table: Table, record_id: int | None, label: str) -> None:
    """Refuse a link to a record that doesn't exist."""
    if record_id is not None and conn.scalar(select(table.c.id).where(table.c.id == record_id)) is None:
        raise RuleError(f"That {label} doesn't exist.", code="link_missing", values={"record": label})


def added_by(user: CurrentUser) -> dict:
    """Column values for a new row: the user both added and last changed it."""
    return {"created_by_id": user.id, "created_by_name": user.name} | changed_by(user)


def changed_by(user: CurrentUser) -> dict:
    """Column values for a changed row."""
    return {"updated_by_id": user.id, "updated_by_name": user.name}


def plural(count: int, word: str) -> str:
    return f"{count} {word}" if count == 1 else f"{count} {word}s"
