from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.policy_version import PolicyVersion


def latest_policy_version(db: Session, website_id: int) -> PolicyVersion | None:
    stmt = (
        select(PolicyVersion)
        .where(PolicyVersion.website_id == website_id)
        .order_by(PolicyVersion.effective_at.desc())
        .limit(1)
    )
    return db.execute(stmt).scalar_one_or_none()


def policy_history(db: Session, website_id: int) -> list[PolicyVersion]:
    stmt = (
        select(PolicyVersion)
        .where(PolicyVersion.website_id == website_id)
        .order_by(PolicyVersion.effective_at.asc())
    )
    return list(db.execute(stmt).scalars().all())
