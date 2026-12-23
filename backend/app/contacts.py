"""Contacts : adresses de l'API."""

from fastapi import APIRouter
from sqlalchemy import Connection

from . import responses
from .db import Db
from .queries import check_link, delete_record, list_contacts, list_deals, only, timeline, update_record
from .schema import contacts, deals, organizations
from .validation import ContactCreate, ContactUpdate, RecordId

router = APIRouter(prefix="/api/contacts", tags=["contacts"])


def get_page(conn: Connection, contact_id: int) -> dict:
    contact = only(list_contacts(conn, contacts.c.id == contact_id))
    contact_deals = list_deals(conn, deals.c.contact_id == contact_id)
    return {
        **contact,
        "deals": contact_deals,
        "activities": timeline(conn, contact_id=contact_id, deal_ids=[deal["id"] for deal in contact_deals]),
    }


@router.get("", response_model=list[responses.Contact])
def list_all(db: Db):
    with db.read() as conn:
        return list_contacts(conn)


@router.post("", response_model=responses.ContactPage, status_code=201)
def create(body: ContactCreate, db: Db):
    values = body.model_dump()
    with db.write() as conn:
        check_link(conn, values, "organization_id", organizations)
        return get_page(conn, conn.execute(contacts.insert().values(values)).inserted_primary_key[0])


@router.get("/{contact_id}", response_model=responses.ContactPage)
def read(contact_id: RecordId, db: Db):
    with db.read() as conn:
        return get_page(conn, contact_id)


@router.patch("/{contact_id}", response_model=responses.ContactPage)
def update(contact_id: RecordId, body: ContactUpdate, db: Db):
    values = body.sent()
    with db.write() as conn:
        check_link(conn, values, "organization_id", organizations)
        update_record(conn, contacts, contact_id, values)
        return get_page(conn, contact_id)


@router.delete("/{contact_id}", status_code=204)
def delete(contact_id: RecordId, db: Db) -> None:
    # Les clés étrangères de la base détachent les affaires et suppriment les activités du contact.
    with db.write() as conn:
        delete_record(conn, contacts, contact_id)
