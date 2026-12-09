from fastapi import APIRouter

from ..constants import STAGES, STATUSES, USER_ACTIVITY_TYPES

router = APIRouter(tags=["meta"])


@router.get("/meta")
def meta() -> dict:
    return {
        "stages": [{**s, "order": i} for i, s in enumerate(STAGES)],
        "statuses": STATUSES,
        "activity_types": USER_ACTIVITY_TYPES,
    }
