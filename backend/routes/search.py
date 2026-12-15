from fastapi import APIRouter
from pydantic import BaseModel

from backend.deps import Conn
from backend.repo import search as repo
from backend.schemas import Stage

router = APIRouter(prefix="/api/search", tags=["search"])


class Hit(BaseModel):
    id: int
    name: str
    secondary: str


class DealHit(Hit):
    stage: Stage


class SearchResults(BaseModel):
    organizations: list[Hit]
    contacts: list[Hit]
    deals: list[DealHit]


@router.get("")
def search(conn: Conn, q: str = "") -> SearchResults:
    return SearchResults.model_validate(repo.search(conn, q))
