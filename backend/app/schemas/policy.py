from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel

from app.schemas.structured_policy import StructuredPolicyAnalysis

DisclosureStatus = Literal["disclosed", "not_mentioned", "unclear"]
TEXT_PREVIEW_LIMIT = 500


class PolicyAnalyzeRequest(BaseModel):
    domain: str
    policy_url: str


class StructuredPolicyClaims(BaseModel):
    """Legacy flat claims used by the deterministic comparison engine."""

    advertising_sharing: DisclosureStatus
    analytics_usage: DisclosureStatus
    browsing_activity: DisclosureStatus
    retention_period: DisclosureStatus
    third_party_sharing: DisclosureStatus


class PolicyAnalyzeResponse(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    policy_url: str
    character_count: int
    content_hash: str
    changed: bool
    text_preview: str
    structured_analysis: StructuredPolicyAnalysis
    analysis_cached: bool


class PolicyVersionRead(BaseModel):
    model_config = ConfigDict(from_attributes=True, alias_generator=to_camel, populate_by_name=True)

    id: int
    policy_url: str
    content_hash: str
    created_at: datetime
    structured_analysis: dict
