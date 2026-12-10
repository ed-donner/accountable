from typing import Literal

from fastapi import APIRouter, Depends
from sqlalchemy import Connection, insert, update

from .. import repo, rules
from ..db import contacts, get_conn
from ..schemas import ContactIn

router = APIRouter(prefix="/contacts", tags=["contacts"])


def _check(conn: Connection, body: ContactIn) -> None:
    if body.organization_id is not None and not repo.organization_exists(conn, body.organization_id):
        raise repo.field_error("organization_id", "Organization not found")


def _exists(conn: Connection, contact_id: int) -> dict:
    row = repo.contact_row(conn, contact_id)
    if row is None:
        raise repo.not_found("Contact")
    return row


@router.get("")
def list_contacts(status: Literal["lead", "qualified", "customer"] | None = None,
                  conn: Connection = Depends(get_conn)) -> list[dict]:
    return repo.list_contacts(conn, contacts.c.status == status) if status else repo.list_contacts(conn)


@router.get("/status-counts")
def status_counts(conn: Connection = Depends(get_conn)) -> dict:
    return repo.status_counts(conn)


@router.post("", status_code=201)
def create_contact(body: ContactIn, conn: Connection = Depends(get_conn)) -> dict:
    _check(conn, body)
    stamp = rules.now_iso()
    new_id = conn.execute(insert(contacts).values(**body.model_dump(), created_at=stamp, updated_at=stamp)).inserted_primary_key[0]
    return repo.get_contact(conn, new_id)


@router.get("/{contact_id}")
def get_contact(contact_id: int, conn: Connection = Depends(get_conn)) -> dict:
    return repo.get_contact(conn, contact_id)


@router.put("/{contact_id}")
def update_contact(contact_id: int, body: ContactIn, conn: Connection = Depends(get_conn)) -> dict:
    _exists(conn, contact_id)
    _check(conn, body)
    conn.execute(update(contacts).where(contacts.c.id == contact_id).values(**body.model_dump(), updated_at=rules.now_iso()))
    return repo.get_contact(conn, contact_id)


@router.get("/{contact_id}/delete-impact")
def contact_delete_impact(contact_id: int, conn: Connection = Depends(get_conn)) -> dict:
    _exists(conn, contact_id)
    return rules.contact_impact(conn, contact_id)


@router.delete("/{contact_id}", status_code=204)
def delete_contact(contact_id: int, conn: Connection = Depends(get_conn)) -> None:
    _exists(conn, contact_id)
    rules.delete_contact(conn, contact_id)


@router.get("/{contact_id}/timeline")
def timeline(contact_id: int, conn: Connection = Depends(get_conn)) -> list[dict]:
    _exists(conn, contact_id)
    return repo.contact_timeline(conn, contact_id)
