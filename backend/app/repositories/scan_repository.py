from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.scan import Scan


def latest_scan(db: Session, website_id: int) -> Scan | None:
    stmt = (
        select(Scan)
        .where(Scan.website_id == website_id)
        .order_by(Scan.scanned_at.desc())
        .limit(1)
    )
    return db.execute(stmt).scalar_one_or_none()


def score_history(db: Session, website_id: int) -> list[Scan]:
    stmt = (
        select(Scan)
        .where(Scan.website_id == website_id)
        .order_by(Scan.scanned_at.asc())
    )
    return list(db.execute(stmt).scalars().all())
