from fastapi import APIRouter, Depends
from sqlalchemy import Connection, insert, update

from .. import config, repo, rules
from ..constants import STAGE_PROBABILITY
from ..db import deals, get_conn
from ..money import to_cents
from ..schemas import DealIn, MoveIn

router = APIRouter(prefix="/deals", tags=["deals"])


def _check(conn: Connection, body: DealIn) -> None:
    if body.organization_id is not None and not repo.organization_exists(conn, body.organization_id):
        raise repo.field_error("organization_id", "Organization not found")
    if body.contact_id is not None and repo.contact_row(conn, body.contact_id) is None:
        raise repo.field_error("contact_id", "Contact not found")


@router.get("")
def list_deals(conn: Connection = Depends(get_conn)) -> list[dict]:
    return repo.list_deals(conn)


@router.post("", status_code=201)
def create_deal(body: DealIn, conn: Connection = Depends(get_conn)) -> dict:
    """R74: a new deal goes to the top of its stage's column."""
    _check(conn, body)
    stamp = rules.now_iso()
    close = body.close_date.isoformat() if body.close_date else None
    if body.stage in ("won", "lost") and close is None:
        close = config.today().isoformat()
    rules.open_slot(conn, body.stage, 0)
    new_id = conn.execute(insert(deals).values(
        name=body.name, organization_id=body.organization_id, contact_id=body.contact_id, stage=body.stage,
        value_cents=to_cents(body.value),
        probability=STAGE_PROBABILITY[body.stage] if body.probability is None else body.probability,
        close_date=close, position=0, created_at=stamp, updated_at=stamp,
    )).inserted_primary_key[0]
    if body.stage == "won":
        rules.promote_to_customer(conn, body.contact_id)
    return repo.get_deal(conn, new_id)


@router.get("/{deal_id}")
def get_deal(deal_id: int, conn: Connection = Depends(get_conn)) -> dict:
    return repo.get_deal(conn, deal_id)


@router.put("/{deal_id}")
def update_deal(deal_id: int, body: DealIn, conn: Connection = Depends(get_conn)) -> dict:
    """A stage change here goes through the same rule as a board drag (R31). A probability or
    close date the form changed by hand is applied after the rule, so it wins (R32, R33)."""
    _check(conn, body)
    before = repo.deal_row(conn, deal_id)
    new_close = body.close_date.isoformat() if body.close_date else None
    probability_edited = body.probability is not None and body.probability != before["probability"]
    close_edited = new_close != before["close_date"]
    if body.stage != before["stage"]:
        # R31: the entry and the promotion go to the main contact the deal has after this edit.
        rules.change_stage(conn, {**before, "contact_id": body.contact_id}, body.stage, 0)
    values = {
        "name": body.name, "organization_id": body.organization_id, "contact_id": body.contact_id,
        "value_cents": to_cents(body.value), "updated_at": rules.now_iso(),
    }
    if probability_edited:
        values["probability"] = body.probability
    if close_edited:
        values["close_date"] = new_close
    conn.execute(update(deals).where(deals.c.id == deal_id).values(**values))
    return repo.get_deal(conn, deal_id)


@router.post("/{deal_id}/move")
def move_deal(deal_id: int, body: MoveIn, conn: Connection = Depends(get_conn)) -> dict:
    rules.move_deal(conn, repo.deal_row(conn, deal_id), body.stage, body.index)
    return repo.get_deal(conn, deal_id)


@router.get("/{deal_id}/delete-impact")
def deal_delete_impact(deal_id: int, conn: Connection = Depends(get_conn)) -> dict:
    repo.deal_row(conn, deal_id)
    return rules.deal_impact(conn, deal_id)


@router.delete("/{deal_id}", status_code=204)
def delete_deal(deal_id: int, conn: Connection = Depends(get_conn)) -> None:
    rules.delete_deal(conn, repo.deal_row(conn, deal_id))


@router.get("/{deal_id}/timeline")
def timeline(deal_id: int, conn: Connection = Depends(get_conn)) -> list[dict]:
    repo.deal_row(conn, deal_id)
    return repo.deal_timeline(conn, deal_id)
