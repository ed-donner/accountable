"""Activités et relances : adresses de l'API."""

from fastapi import APIRouter
from sqlalchemy import Connection, select

from . import responses
from .db import Db
from .errors import FieldError, NotFound
from .queries import check_link, delete_record, fetch_activities, only, select_activities, update_record
from .schema import activities, contacts, deals
from .validation import ActivityCreate, ActivityUpdate, RecordId

router = APIRouter(prefix="/api/activities", tags=["activities"])


def get_activity(conn: Connection, activity_id: int) -> dict:
    return only(fetch_activities(conn, select_activities().where(activities.c.id == activity_id)))


def _editable(conn: Connection, activity_id: int):
    row = conn.execute(select(activities).where(activities.c.id == activity_id)).one_or_none()
    if row is None:
        raise NotFound()
    if row.type == "stage_change":
        raise FieldError("type", "Un changement d'étape ne peut être ni modifié ni supprimé.")
    return row


@router.post("", response_model=responses.Activity, status_code=201)
def create(body: ActivityCreate, db: Db):
    values = body.model_dump()
    if (body.contact_id is None) == (body.deal_id is None):
        raise FieldError("contact_id", "Rattachez l'activité à un contact ou à une affaire.")
    values["done"] = body.done and body.follow_up_date is not None
    with db.write() as conn:
        check_link(conn, values, "contact_id", contacts)
        check_link(conn, values, "deal_id", deals)
        return get_activity(conn, conn.execute(activities.insert().values(values)).inserted_primary_key[0])


@router.patch("/{activity_id}", response_model=responses.Activity)
def update(activity_id: RecordId, body: ActivityUpdate, db: Db):
    values = body.sent()
    with db.write() as conn:
        row = _editable(conn, activity_id)
        # « Faite » n'existe que s'il y a une date de relance.
        if values.get("follow_up_date", row.follow_up_date) is None:
            values["done"] = False
        update_record(conn, activities, activity_id, values)
        return get_activity(conn, activity_id)


@router.delete("/{activity_id}", status_code=204)
def delete(activity_id: RecordId, db: Db) -> None:
    with db.write() as conn:
        _editable(conn, activity_id)
        delete_record(conn, activities, activity_id)
