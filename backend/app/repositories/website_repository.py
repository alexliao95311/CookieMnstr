from datetime import datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.website import Website


def get_by_domain(db: Session, domain: str) -> Website | None:
    return db.execute(select(Website).where(Website.domain == domain)).scalar_one_or_none()


def list_websites(db: Session, query: str | None = None) -> list[Website]:
    stmt = select(Website)
    if query:
        stmt = stmt.where(Website.domain.ilike(f"%{query}%"))
    return list(db.execute(stmt).scalars().all())


def get_or_create(db: Session, domain: str, display_name: str | None = None) -> Website:
    website = get_by_domain(db, domain)
    if website:
        return website
    website = Website(domain=domain, display_name=display_name or domain)
    db.add(website)
    db.flush()
    return website


def update_website_from_scan(
    website: Website,
    score: int,
    grade: str,
    scanned_at: datetime,
) -> None:
    website.current_score = score
    website.current_grade = grade
    website.last_scanned_at = scanned_at
    website.updated_at = datetime.now(scanned_at.tzinfo)
