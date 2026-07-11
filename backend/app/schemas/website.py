from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel

from app.schemas.finding import FindingRead

Grade = Literal["A", "B", "C", "D", "F"]


class WebsiteSummary(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    domain: str
    display_name: str
    category: str
    score: int
    grade: Grade
    last_scanned_at: datetime
    is_demo: bool = False


class CookieSummaryRead(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    total: int
    by_category: dict[str, int]
    third_party_count: int
    persistent_over_one_year_count: int


class TrackerSummaryRead(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    id: str
    name: str
    category: str


class ScanContextRead(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    scanned_at: datetime
    extension_version: str | None
    source: str
    source_label: str


class PositivePracticeRead(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    id: str
    title: str
    description: str


class BehaviorPolicyFindingRead(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    rule_id: str
    title: str
    severity: str
    explanation: str
    observed_evidence: str
    policy_evidence: str
    confidence: str
    score_impact: int


class ScoreBreakdown(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    starting_score: int
    deductions: list[FindingRead]
    final_score: int
    grade: Grade


class Warning(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    id: str
    summary: str
    detail: str
    confidence: str
    created_at: datetime
    severity: str = "medium"
    category: str = "other"


class CategoryRankRead(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    rank: int | None
    total_in_category: int
    category: str
    category_label: str
    is_rankable: bool
    message: str | None = None


class WebsiteProfile(WebsiteSummary):
    category_rank: CategoryRankRead | None = None
    tracker_count: int = 0
    score_breakdown: ScoreBreakdown
    warnings: list[Warning]
    positive_practices: list[PositivePracticeRead] = []
    behavior_policy_findings: list[BehaviorPolicyFindingRead] = []
    cookie_summary: CookieSummaryRead | None = None
    trackers: list[TrackerSummaryRead] = []
    scan_context: ScanContextRead | None = None
    policy_url: str | None
    policy_summary: str | None


class ScoreHistoryPoint(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    scanned_at: datetime
    score: int


class PolicyChangeSummary(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    domain: str
    display_name: str
    policy_url: str
    summary: str
    changed_at: datetime
    is_demo: bool = False


class HomePageData(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    recently_analyzed: list[WebsiteSummary]
    top_ranked: list[dict]
    recent_policy_changes: list[PolicyChangeSummary]
    recently_improved: list[dict]
    recently_declined: list[dict]
