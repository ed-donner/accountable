from fastapi import APIRouter

from .. import dashboard
from ..db import Conn

router = APIRouter(tags=["dashboard"])


@router.get("/dashboard")
def get_dashboard(conn: Conn) -> dict:
    return dashboard.build(conn)
