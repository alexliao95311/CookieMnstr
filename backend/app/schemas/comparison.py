from typing import Literal

from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel

Severity = Literal["low", "medium", "high"]
Confidence = Literal["low", "medium", "high"]


class ComparisonWarningRead(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    rule_id: str
    title: str
    severity: Severity
    explanation: str
    observed_evidence: str
    policy_evidence: str
    confidence: Confidence
    score_impact: int = Field(alias="scoreImpact")


class CompareWebsiteResponse(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    domain: str
    warnings: list[ComparisonWarningRead]
    score: int
    grade: str
    findings_saved: int
