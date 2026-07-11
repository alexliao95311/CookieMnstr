from datetime import datetime
from typing import Literal

from pydantic import BaseModel

DisclosureStatus = Literal["disclosed", "not_mentioned", "unclear"]


class PolicyAnalyzeRequest(BaseModel):
    url: str
    domain: str | None = None


class StructuredPolicyClaims(BaseModel):
    """Structured claims extracted from policy text by OpenRouter, validated
    before ever being used by the deterministic comparison engine."""

    advertising_sharing: DisclosureStatus
    analytics_usage: DisclosureStatus
    browsing_activity: DisclosureStatus
    retention_period: DisclosureStatus
    third_party_sharing: DisclosureStatus


class PolicyAnalyzeResponse(BaseModel):
    url: str
    content_hash: str
    claims: StructuredPolicyClaims
    summary: str


class PolicyVersionRead(BaseModel):
    id: int
    url: str
    content_hash: str
    effective_at: datetime
    structured_data: dict

    model_config = {"from_attributes": True}
