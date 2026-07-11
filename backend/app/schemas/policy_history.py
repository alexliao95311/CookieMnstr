from typing import Literal

from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel

PolicyChangeType = Literal[
    "ai_training_added",
    "advertising_sharing_added",
    "deletion_right_removed",
    "retention_wording_changed",
    "collected_data_category_added",
    "sharing_category_added",
    "field_removed",
    "field_changed",
]


class PolicyFieldChange(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    change_type: PolicyChangeType
    title: str
    description: str
    field_path: str
    previous_value: str
    new_value: str


class PolicyHistoryEvent(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    version_id: int
    created_at: str
    policy_url: str
    content_hash: str
    changes: list[PolicyFieldChange]
    meaningful: bool


class PolicyHistoryResponse(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    domain: str
    events: list[PolicyHistoryEvent]
