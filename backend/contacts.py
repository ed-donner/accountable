from typing import Annotated, Literal

from fastapi import APIRouter, Depends, Response
from pydantic import BaseModel, field_validator
from sqlalchemy import select
from sqlalchemy.engine import Engine

from .db import contacts, deals, get_engine, organizations, write_transaction
from .records import Name, RecordId, ShortText, check_organization, get_record, problem

router = APIRouter(prefix="/api/contacts")
Database = Annotated[Engine, Depends(get_engine)]
Status = Literal["Lead", "Qualified", "Customer"]
query = select(contacts, organizations.c.name.label("organization_name")).join(organizations)


class ContactInput(BaseModel):
    name: Name
    organization_id: RecordId
    status: Status = "Lead"
    email: ShortText | None = None
    phone: ShortText | None = None
    job_title: ShortText | None = None

    @field_validator("email")
    @classmethod
    def validate_email(cls, value):
        if value:
            local, separator, domain = value.partition("@")
            if not local or not separator or not domain or "@" in domain or any(c.isspace() for c in value):
                raise ValueError("Enter a valid email address.")
        return value or None


class Contact(ContactInput):
    id: int
    organization_name: str


def get_contact(connection, record_id):
    return get_record(connection, query, contacts, record_id, "Contact")


@router.get("", response_model=list[Contact])
def list_contacts(engine: Database, organization_id: int | None = None):
    statement = query.order_by(contacts.c.name, contacts.c.id)
    if organization_id is not None:
        statement = statement.where(contacts.c.organization_id == organization_id)
    with engine.connect() as connection:
        return connection.execute(statement).mappings().all()


@router.get("/{record_id}", response_model=Contact)
def read_contact(record_id: int, engine: Database):
    with engine.connect() as connection:
        return get_contact(connection, record_id)


@router.post("", status_code=201, response_model=Contact)
def create_contact(body: ContactInput, engine: Database):
    with write_transaction(engine) as connection:
        check_organization(connection, body.organization_id, organizations)
        record_id = connection.execute(contacts.insert().values(**body.model_dump())).inserted_primary_key[0]
        return get_contact(connection, record_id)


@router.put("/{record_id}", response_model=Contact)
def edit_contact(record_id: int, body: ContactInput, engine: Database):
    with write_transaction(engine) as connection:
        existing = get_contact(connection, record_id)
        check_organization(connection, body.organization_id, organizations)
        if body.organization_id != existing["organization_id"]:
            linked = connection.scalars(select(deals.c.name).where(
                deals.c.main_contact_id == record_id, deals.c.organization_id != body.organization_id,
            ).order_by(deals.c.name)).all()
            if linked:
                message = f"Change or clear the main contact on {', '.join(linked)} before reassigning this contact."
                problem(409, message, organization_id=message)
        connection.execute(contacts.update().where(contacts.c.id == record_id).values(**body.model_dump()))
        return get_contact(connection, record_id)


@router.get("/{record_id}/deletion")
def preview_deletion(record_id: int, engine: Database):
    with engine.connect() as connection:
        get_contact(connection, record_id)
    return {
        "allowed": True,
        "message": "This clears the main-contact link on any linked deals and keeps those deals and their timelines. "
                   "It deletes this contact’s activities and follow-ups.",
    }


@router.delete("/{record_id}", status_code=204)
def delete_contact(record_id: int, engine: Database):
    with write_transaction(engine) as connection:
        get_contact(connection, record_id)
        connection.execute(contacts.delete().where(contacts.c.id == record_id))
    return Response(status_code=204)
