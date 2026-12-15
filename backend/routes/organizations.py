from fastapi import APIRouter

from backend.deps import Conn, Now, Today, User
from backend.repo import organizations as repo
from backend.schemas import OrganizationDetail, OrganizationIn, OrganizationRow

router = APIRouter(prefix="/api/organizations", tags=["organizations"])


@router.get("")
def list_organizations(conn: Conn) -> list[OrganizationRow]:
    return [OrganizationRow.model_validate(row) for row in repo.list_organizations(conn)]


@router.post("", status_code=201)
def create_organization(data: OrganizationIn, conn: Conn, today: Today, now: Now, user: User) -> OrganizationDetail:
    return OrganizationDetail.model_validate(repo.create(conn, data, today, now, user))


@router.get("/{org_id}")
def get_organization(org_id: int, conn: Conn, today: Today) -> OrganizationDetail:
    return OrganizationDetail.model_validate(repo.get(conn, org_id, today))


@router.put("/{org_id}")
def update_organization(org_id: int, data: OrganizationIn, conn: Conn, today: Today, user: User) -> OrganizationDetail:
    return OrganizationDetail.model_validate(repo.update_organization(conn, org_id, data, today, user))


@router.delete("/{org_id}", status_code=204)
def delete_organization(org_id: int, conn: Conn) -> None:
    repo.delete_organization(conn, org_id)
