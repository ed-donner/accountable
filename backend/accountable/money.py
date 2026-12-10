"""Money is stored as integer cents and converted only at the API edge."""

from decimal import ROUND_HALF_UP, Decimal


def to_cents(dollars: Decimal | float | int) -> int:
    return int((Decimal(str(dollars)) * 100).quantize(Decimal(1), rounding=ROUND_HALF_UP))


def to_dollars(cents: int | None) -> float:
    return round((cents or 0) / 100, 2)
