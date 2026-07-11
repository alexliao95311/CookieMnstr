from datetime import datetime
from typing import Literal

from pydantic import BaseModel

from app.schemas.finding import FindingRead

Grade = Literal["A", "B", "C", "D", "F"]


class WebsiteSummary(BaseModel):
    domain: str
    display_name: str
    category: str
    score: int
    grade: Grade
    last_scanned_at: datetime


class ScoreBreakdown(BaseModel):
    starting_score: int
    deductions: list[FindingRead]
    final_score: int
    grade: Grade


class Warning(BaseModel):
    id: str
    summary: str
    detail: str
    confidence: str
    created_at: datetime


class WebsiteProfile(WebsiteSummary):
    score_breakdown: ScoreBreakdown
    warnings: list[Warning]
    policy_url: str | None
    policy_summary: str | None


class ScoreHistoryPoint(BaseModel):
    scanned_at: datetime
    score: int
