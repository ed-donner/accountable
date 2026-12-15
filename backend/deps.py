"""Request dependencies: a connection in a transaction, the signed-in user and the clock."""

from collections.abc import Iterator
from datetime import date, datetime
from typing import Annotated
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from fastapi import Depends, Header, Request
from sqlalchemy import Connection

from backend.auth import CurrentUser, current_user


def get_conn(request: Request) -> Iterator[Connection]:
    """One transaction per request, committed before the response is sent."""
    with request.app.state.engine.begin() as conn:
        yield conn


def get_zone(x_timezone: Annotated[str, Header()] = "") -> ZoneInfo:
    """The browser's time zone from `X-Timezone`, or UTC when it is missing or unknown."""
    try:
        return ZoneInfo(x_timezone)
    except (ZoneInfoNotFoundError, ValueError):
        return ZoneInfo("UTC")


Zone = Annotated[ZoneInfo, Depends(get_zone)]


def get_today(zone: Zone) -> date:
    return datetime.now(zone).date()


def get_now(zone: Zone) -> datetime:
    """The local clock time in the browser's zone, with no zone attached, as it is stored."""
    return datetime.now(zone).replace(microsecond=0, tzinfo=None)


Conn = Annotated[Connection, Depends(get_conn, scope="function")]
User = Annotated[CurrentUser, Depends(current_user)]
Today = Annotated[date, Depends(get_today)]
Now = Annotated[datetime, Depends(get_now)]
