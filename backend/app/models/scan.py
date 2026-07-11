from datetime import datetime, timezone

from sqlalchemy import JSON, DateTime, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Scan(Base):
    __tablename__ = "scans"

    id: Mapped[int] = mapped_column(primary_key=True)
    website_id: Mapped[int] = mapped_column(ForeignKey("websites.id"), index=True, nullable=False)
    source: Mapped[str] = mapped_column(String(32), default="extension", nullable=False)
    scanned_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
    cookie_summary: Mapped[dict] = mapped_column(JSON, default=dict)
    trackers: Mapped[list] = mapped_column(JSON, default=list)
    consent_banner: Mapped[dict] = mapped_column(JSON, default=dict)
    policy_url: Mapped[str | None] = mapped_column(String(2048), nullable=True)
    final_score: Mapped[int] = mapped_column(Integer, nullable=False)
    grade: Mapped[str] = mapped_column(String(1), nullable=False)

    website: Mapped["Website"] = relationship(back_populates="scans")
    findings: Mapped[list["Finding"]] = relationship(back_populates="scan", cascade="all, delete-orphan")
