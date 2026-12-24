from typing import Annotated

from fastapi import APIRouter, Depends, Response
from pydantic import BaseModel, StringConstraints, field_validator
from sqlalchemy import func, select
from sqlalchemy.engine import Engine

from .db import contacts, deals, get_engine, organizations, write_transaction
from .records import Name, ShortText, get_record, problem

router = APIRouter(prefix="/api/organizations")
Database = Annotated[Engine, Depends(get_engine)]
query = select(organizations)


class OrganizationInput(BaseModel):
    name: Name
    website: ShortText | None = None
    industry: ShortText | None = None
    notes: Annotated[str, StringConstraints(strip_whitespace=True, max_length=10000)] | None = None

    @field_validator("website")
    @classmethod
    def validate_website(cls, value):
        from urllib.parse import urlsplit

        if value:
            try:
                parts = urlsplit(value)
                if parts.scheme in {"http", "https"} and parts.hostname and not any(c.isspace() for c in value):
                    return value
            except ValueError:
                pass
            raise ValueError("Enter a website starting with https:// or http://.")
        return None


class Organization(OrganizationInput):
    id: int


def get_organization(connection, record_id):
    return get_record(connection, query, organizations, record_id, "Organization")


@router.get("", response_model=list[Organization])
def list_organizations(engine: Database):
    with engine.connect() as connection:
        return connection.execute(query.order_by(organizations.c.name, organizations.c.id)).mappings().all()


@router.get("/{record_id}", response_model=Organization)
def read_organization(record_id: int, engine: Database):
    with engine.connect() as connection:
        return get_organization(connection, record_id)


@router.post("", status_code=201, response_model=Organization)
def create_organization(body: OrganizationInput, engine: Database):
    with write_transaction(engine) as connection:
        record_id = connection.execute(organizations.insert().values(**body.model_dump())).inserted_primary_key[0]
        return get_organization(connection, record_id)


@router.put("/{record_id}", response_model=Organization)
def edit_organization(record_id: int, body: OrganizationInput, engine: Database):
    with write_transaction(engine) as connection:
        get_organization(connection, record_id)
        connection.execute(organizations.update().where(organizations.c.id == record_id).values(**body.model_dump()))
        return get_organization(connection, record_id)


def deletion(connection, record_id):
    get_organization(connection, record_id)
    counts = [
        connection.scalar(select(func.count()).select_from(table).where(table.c.organization_id == record_id))
        for table in (contacts, deals)
    ]
    if any(counts):
        return {
            "allowed": False,
            "message": f"This organization has {counts[0]} linked contacts and {counts[1]} linked deals. "
                       "Reassign or remove them before deleting the organization.",
        }
    return {"allowed": True, "message": "This permanently deletes the organization."}


@router.get("/{record_id}/deletion")
def preview_deletion(record_id: int, engine: Database):
    with engine.connect() as connection:
        return deletion(connection, record_id)


@router.delete("/{record_id}", status_code=204)
def delete_organization(record_id: int, engine: Database):
    with write_transaction(engine) as connection:
        preview = deletion(connection, record_id)
        if not preview["allowed"]:
            problem(409, preview["message"])
        connection.execute(organizations.delete().where(organizations.c.id == record_id))
    return Response(status_code=204)
