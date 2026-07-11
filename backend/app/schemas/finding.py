from typing import Literal

from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel

Confidence = Literal["low", "medium", "high"]


class FindingRead(BaseModel):
    model_config = ConfigDict(from_attributes=True, alias_generator=to_camel, populate_by_name=True)

    rule_id: str
    category: str
    severity: Confidence
    title: str
    description: str
    evidence: dict | str
    points_deducted: int
    confidence: Confidence

    @property
    def points(self) -> int:
        return self.points_deducted

    @property
    def explanation(self) -> str:
        return self.description
