from datetime import datetime, timezone

from fastapi import Request


def local_now() -> datetime:
    return datetime.now().astimezone()


def get_clock(request: Request):
    return request.app.state.clock


def timestamp(value: datetime) -> str:
    return value.astimezone(timezone.utc).isoformat(timespec="microseconds")
