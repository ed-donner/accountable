"""Request dependencies: a connection in a transaction, and the clock."""

from collections.abc import Iterator
from datetime import date, datetime
from typing import Annotated

from fastapi import Depends, Request
from sqlalchemy import Connection


def get_conn(request: Request) -> Iterator[Connection]:
    """One transaction per request, committed before the response is sent."""
    with request.app.state.engine.begin() as conn:
        yield conn


def get_today() -> date:
    return date.today()


def get_now() -> datetime:
    return datetime.now().replace(microsecond=0)


Conn = Annotated[Connection, Depends(get_conn, scope="function")]
Today = Annotated[date, Depends(get_today)]
Now = Annotated[datetime, Depends(get_now)]
