from fastapi import APIRouter

from backend import timeline
from backend.db import contacts
from backend.deps import Conn, Now, Today, User
from backend.repo import contacts as repo
from backend.schemas import ContactDetail, ContactIn, ContactList, Status, TimelineEntry

router = APIRouter(prefix="/api/contacts", tags=["contacts"])


@router.get("")
def list_contacts(conn: Conn, status: Status | None = None) -> ContactList:
    where = [contacts.c.status == status] if status else []
    return ContactList(items=repo.list_contacts(conn, *where), counts=repo.status_counts(conn))


@router.post("", status_code=201)
def create_contact(data: ContactIn, conn: Conn, today: Today, now: Now, user: User) -> ContactDetail:
    return ContactDetail.model_validate(repo.create(conn, data, today, now, user))


@router.get("/{contact_id}")
def get_contact(contact_id: int, conn: Conn, today: Today) -> ContactDetail:
    return ContactDetail.model_validate(repo.get(conn, contact_id, today))


@router.put("/{contact_id}")
def update_contact(contact_id: int, data: ContactIn, conn: Conn, today: Today, user: User) -> ContactDetail:
    return ContactDetail.model_validate(repo.update_contact(conn, contact_id, data, today, user))


@router.delete("/{contact_id}", status_code=204)
def delete_contact(contact_id: int, conn: Conn) -> None:
    repo.delete_contact(conn, contact_id)


@router.get("/{contact_id}/timeline")
def contact_timeline(contact_id: int, conn: Conn, today: Today) -> list[TimelineEntry]:
    return [TimelineEntry.model_validate(row) for row in timeline.contact_timeline(conn, contact_id, today)]
