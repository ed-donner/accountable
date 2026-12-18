from fastapi import APIRouter

from backend import dashboard
from backend.deps import Conn, Today
from backend.schemas import Dashboard

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("")
def get_dashboard(conn: Conn, today: Today) -> Dashboard:
    return Dashboard.model_validate(dashboard.build(conn, today))
