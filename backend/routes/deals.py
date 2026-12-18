from fastapi import APIRouter

from backend import timeline
from backend.deps import Conn, Now, Today, User
from backend.repo import deals as repo
from backend.schemas import DealDetail, DealIn, DealRow, MoveIn, TimelineEntry

router = APIRouter(prefix="/api/deals", tags=["deals"])


@router.get("")
def list_deals(conn: Conn, today: Today) -> list[DealRow]:
    return [DealRow.model_validate(row) for row in repo.list_deals(conn, today)]


@router.post("", status_code=201)
def create_deal(data: DealIn, conn: Conn, today: Today, now: Now, user: User) -> DealDetail:
    return DealDetail.model_validate(repo.create(conn, data, today, now, user))


@router.get("/{deal_id}")
def get_deal(deal_id: int, conn: Conn, today: Today) -> DealDetail:
    return DealDetail.model_validate(repo.get(conn, deal_id, today))


@router.put("/{deal_id}")
def update_deal(deal_id: int, data: DealIn, conn: Conn, today: Today, now: Now, user: User) -> DealDetail:
    return DealDetail.model_validate(repo.update_deal(conn, deal_id, data, today, now, user))


@router.post("/{deal_id}/move")
def move_deal(deal_id: int, data: MoveIn, conn: Conn, today: Today, now: Now, user: User) -> DealDetail:
    return DealDetail.model_validate(repo.move(conn, deal_id, data.stage, data.position, today, now, user))


@router.delete("/{deal_id}", status_code=204)
def delete_deal(deal_id: int, conn: Conn) -> None:
    repo.delete_deal(conn, deal_id)


@router.get("/{deal_id}/timeline")
def deal_timeline(deal_id: int, conn: Conn, today: Today) -> list[TimelineEntry]:
    return [TimelineEntry.model_validate(row) for row in timeline.deal_timeline(conn, deal_id, today)]
