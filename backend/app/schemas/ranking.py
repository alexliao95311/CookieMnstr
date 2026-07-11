from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel

from app.schemas.website import WebsiteSummary

Grade = Literal["A", "B", "C", "D", "F"]


class RankingEntryRead(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    rank: int
    tied_count: int
    domain: str
    display_name: str
    category: str
    score: int
    grade: Grade
    last_scanned_at: datetime
    tracker_count: int
    is_demo: bool = False


class RankingsResponse(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    category: str | None
    category_label: str | None
    entries: list[RankingEntryRead]
    total_ranked: int
    excluded_insufficient_evidence: int
    message: str | None = None
