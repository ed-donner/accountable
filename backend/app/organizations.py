"""Organisations : adresses de l'API."""

from fastapi import APIRouter
from sqlalchemy import Connection

from . import responses
from .db import Db
from .queries import delete_record, list_contacts, list_deals, list_organizations, only, update_record
from .schema import contacts, deals, organizations
from .validation import OrganizationCreate, OrganizationUpdate, RecordId

router = APIRouter(prefix="/api/organizations", tags=["organizations"])


def get_page(conn: Connection, organization_id: int) -> dict:
    return {
        **only(list_organizations(conn, organizations.c.id == organization_id)),
        "contacts": list_contacts(conn, contacts.c.organization_id == organization_id),
        "deals": list_deals(conn, deals.c.organization_id == organization_id),
    }


@router.get("", response_model=list[responses.Organization])
def list_all(db: Db):
    with db.read() as conn:
        return list_organizations(conn)


@router.post("", response_model=responses.OrganizationPage, status_code=201)
def create(body: OrganizationCreate, db: Db):
    with db.write() as conn:
        new_id = conn.execute(organizations.insert().values(body.model_dump())).inserted_primary_key[0]
        return get_page(conn, new_id)


@router.get("/{organization_id}", response_model=responses.OrganizationPage)
def read(organization_id: RecordId, db: Db):
    with db.read() as conn:
        return get_page(conn, organization_id)


@router.patch("/{organization_id}", response_model=responses.OrganizationPage)
def update(organization_id: RecordId, body: OrganizationUpdate, db: Db):
    with db.write() as conn:
        update_record(conn, organizations, organization_id, body.sent())
        return get_page(conn, organization_id)


@router.delete("/{organization_id}", status_code=204)
def delete(organization_id: RecordId, db: Db) -> None:
    # Les clés étrangères de la base détachent les contacts et les affaires.
    with db.write() as conn:
        delete_record(conn, organizations, organization_id)
