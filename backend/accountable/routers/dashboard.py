from fastapi import APIRouter, Depends
from sqlalchemy import Connection

from .. import dashboard
from ..db import get_conn

router = APIRouter(tags=["dashboard"])


@router.get("/dashboard")
def get_dashboard(conn: Connection = Depends(get_conn)) -> dict:
    return dashboard.build(conn)
