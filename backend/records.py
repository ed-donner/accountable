from datetime import date
from typing import Annotated

from fastapi import HTTPException
from pydantic import BeforeValidator, Field, StringConstraints
from sqlalchemy import select

Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]
ShortText = Annotated[str, StringConstraints(strip_whitespace=True, max_length=500)]
RecordId = Annotated[int, Field(strict=True, gt=0)]


def calendar_date(value):
    if type(value) is date:
        return value
    if isinstance(value, str):
        try:
            parsed = date.fromisoformat(value)
            if value == parsed.isoformat():
                return parsed
        except ValueError:
            pass
    raise ValueError("Enter a calendar date in YYYY-MM-DD format.")


CalendarDate = Annotated[date, BeforeValidator(calendar_date)]


def problem(status, message, **fields):
    raise HTTPException(status, detail={"message": message, "fields": fields})


def get_record(connection, statement, table, record_id, label):
    row = connection.execute(statement.where(table.c.id == record_id)).mappings().one_or_none()
    if row is None:
        problem(404, f"{label} was not found.")
    return dict(row)


def check_organization(connection, organization_id, table):
    if connection.scalar(select(table.c.id).where(table.c.id == organization_id)) is None:
        problem(422, "Choose an existing organization.", organization_id="Choose an existing organization.")
