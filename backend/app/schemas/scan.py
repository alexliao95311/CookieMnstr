from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.finding import FindingRead

CookieCategory = Literal["essential", "preferences", "analytics", "advertising", "unknown"]
TrackerCategory = Literal["analytics", "advertising", "session_recording", "social", "other"]


class CookieSummaryIn(BaseModel):
    total: int
    by_category: dict[CookieCategory, int]
    third_party_count: int
    persistent_over_one_year_count: int
    insecure_count: int


class DetectedTrackerIn(BaseModel):
    id: str
    name: str
    category: TrackerCategory


class ConsentBannerSignalIn(BaseModel):
    id: str
    description: str
    severity: Literal["low", "medium", "high"]


class ConsentBannerIn(BaseModel):
    detected: bool
    signals: list[ConsentBannerSignalIn] = Field(default_factory=list)


class PolicyCandidateIn(BaseModel):
    url: str
    score: int


class ScanCreate(BaseModel):
    """Sanitized scan payload submitted by the extension. Must never contain
    cookie values, tokens, or credentials — the API layer rejects payloads
    that carry those fields before this schema is ever parsed."""

    model_config = ConfigDict(extra="forbid")

    domain: str
    scanned_at: datetime
    cookie_summary: CookieSummaryIn
    trackers: list[DetectedTrackerIn] = Field(default_factory=list)
    consent_banner: ConsentBannerIn
    policy_best: PolicyCandidateIn | None = None
    final_score: int = Field(ge=0, le=100)
    grade: Literal["A", "B", "C", "D", "F"]
    deductions: list[FindingRead] = Field(default_factory=list)


class ScanRead(BaseModel):
    id: int
    source: str
    scanned_at: datetime
    final_score: int
    grade: str
    policy_url: str | None
    findings: list[FindingRead]

    model_config = {"from_attributes": True}
