from fastapi import APIRouter
from sqlalchemy import Connection, insert, update

from .. import repo, rules
from ..db import Conn, organizations
from ..schemas import OrganizationIn

router = APIRouter(prefix="/organizations", tags=["organizations"])


def _exists(conn: Connection, org_id: int) -> None:
    if not repo.organization_exists(conn, org_id):
        raise repo.not_found("Organization")


@router.get("")
def list_organizations(conn: Conn) -> list[dict]:
    return repo.list_organizations(conn)


@router.post("", status_code=201)
def create_organization(body: OrganizationIn, conn: Conn) -> dict:
    stamp = rules.now_iso()
    new_id = conn.execute(
        insert(organizations)
        .values(**body.model_dump(), created_at=stamp, updated_at=stamp)
        .returning(organizations.c.id)
    ).scalar_one()
    return repo.get_organization(conn, new_id)


@router.get("/{org_id}")
def get_organization(org_id: int, conn: Conn) -> dict:
    return repo.get_organization(conn, org_id)


@router.put("/{org_id}")
def update_organization(org_id: int, body: OrganizationIn, conn: Conn) -> dict:
    _exists(conn, org_id)
    conn.execute(
        update(organizations)
        .where(organizations.c.id == org_id)
        .values(**body.model_dump(), updated_at=rules.now_iso())
    )
    return repo.get_organization(conn, org_id)


@router.get("/{org_id}/delete-impact")
def organization_delete_impact(org_id: int, conn: Conn) -> dict:
    _exists(conn, org_id)
    return rules.organization_impact(conn, org_id)


@router.delete("/{org_id}", status_code=204)
def delete_organization(org_id: int, conn: Conn) -> None:
    _exists(conn, org_id)
    rules.delete_organization(conn, org_id)


@router.get("/{org_id}/timeline")
def timeline(org_id: int, conn: Conn) -> list[dict]:
    _exists(conn, org_id)
    return repo.organization_timeline(conn, org_id)
