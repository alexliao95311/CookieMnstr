from datetime import datetime

from app.models.scan import Scan
from app.repositories.scan_repository import score_history


def score_history_points_by_date(scans: list[Scan]) -> list[tuple[datetime, int]]:
    """Collapse multiple scans on the same day to the latest score for that date."""
    by_day: dict[str, tuple[datetime, int]] = {}
    for scan in scans:
        day_key = scan.created_at.date().isoformat()
        existing = by_day.get(day_key)
        if existing is None or scan.created_at >= existing[0]:
            by_day[day_key] = (scan.created_at, scan.score)
    return sorted(by_day.values(), key=lambda item: item[0])


def score_history_from_repository(db, website_id: int) -> list[tuple[datetime, int]]:
    return score_history_points_by_date(score_history(db, website_id))
