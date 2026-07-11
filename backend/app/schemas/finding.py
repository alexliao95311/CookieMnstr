from typing import Literal

from pydantic import BaseModel

Confidence = Literal["low", "medium", "high"]


class FindingRead(BaseModel):
    rule_id: str
    points: int
    explanation: str
    evidence: str
    confidence: Confidence

    model_config = {"from_attributes": True}
