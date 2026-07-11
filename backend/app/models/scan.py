from datetime import datetime, timezone

from sqlalchemy import JSON, DateTime, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Scan(Base):
    __tablename__ = "scans"

    id: Mapped[int] = mapped_column(primary_key=True)
    website_id: Mapped[int] = mapped_column(ForeignKey("websites.id"), index=True, nullable=False)
    source: Mapped[str] = mapped_column(String(32), default="extension", nullable=False)
    extension_version: Mapped[str | None] = mapped_column(String(64), nullable=True)
    raw_summary: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    score: Mapped[int] = mapped_column(Integer, nullable=False)
    grade: Mapped[str] = mapped_column(String(1), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )

    website: Mapped["Website"] = relationship(back_populates="scans")
    findings: Mapped[list["Finding"]] = relationship(back_populates="scan", cascade="all, delete-orphan")

    @property
    def cookie_summary(self) -> dict:
        return self.raw_summary.get("cookie_summary", {})

    @property
    def trackers(self) -> list:
        return self.raw_summary.get("trackers", [])

    @property
    def policy_url(self) -> str | None:
        policy_best = self.raw_summary.get("policy_best")
        if isinstance(policy_best, dict):
            return policy_best.get("url")
        return None
