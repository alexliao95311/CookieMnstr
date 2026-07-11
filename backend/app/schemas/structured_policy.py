from typing import Literal

from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel

FieldValue = Literal["true", "false", "unclear", "not_mentioned"]
Confidence = Literal["low", "medium", "high"]

_model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)
_strict_model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, extra="forbid")


class PolicyFieldClaim(BaseModel):
    model_config = _model_config

    value: FieldValue
    evidence: str = Field(max_length=500)
    confidence: Confidence


class DataCollectedClaims(BaseModel):
    model_config = _model_config

    account_information: PolicyFieldClaim
    payment_information: PolicyFieldClaim
    precise_location: PolicyFieldClaim
    approximate_location: PolicyFieldClaim
    contacts: PolicyFieldClaim
    browsing_activity: PolicyFieldClaim
    device_identifiers: PolicyFieldClaim
    biometric_information: PolicyFieldClaim
    user_content: PolicyFieldClaim


class DataUsageClaims(BaseModel):
    model_config = _model_config

    service_operation: PolicyFieldClaim
    personalization: PolicyFieldClaim
    analytics: PolicyFieldClaim
    advertising: PolicyFieldClaim
    fraud_prevention: PolicyFieldClaim
    ai_or_model_training: PolicyFieldClaim


class DataSharingClaims(BaseModel):
    model_config = _model_config

    service_providers: PolicyFieldClaim
    advertisers: PolicyFieldClaim
    affiliates: PolicyFieldClaim
    government_or_legal_requests: PolicyFieldClaim
    sale_of_data: PolicyFieldClaim


class UserRightsClaims(BaseModel):
    model_config = _model_config

    access: PolicyFieldClaim
    correction: PolicyFieldClaim
    deletion: PolicyFieldClaim
    portability: PolicyFieldClaim
    opt_out_of_sale_or_sharing: PolicyFieldClaim


class OtherPolicyClaims(BaseModel):
    model_config = _model_config

    retention_period_clarity: PolicyFieldClaim
    children_or_minors: PolicyFieldClaim
    international_transfers: PolicyFieldClaim
    policy_change_notice: PolicyFieldClaim


class StructuredPolicyAnalysis(BaseModel):
    model_config = _strict_model_config

    data_collected: DataCollectedClaims
    data_usage: DataUsageClaims
    data_sharing: DataSharingClaims
    user_rights: UserRightsClaims
    other: OtherPolicyClaims


def field_to_disclosure_status(claim: PolicyFieldClaim) -> Literal["disclosed", "not_mentioned", "unclear"]:
    if claim.value in ("true", "false"):
        return "disclosed"
    if claim.value == "unclear":
        return "unclear"
    return "not_mentioned"


def summary_from_analysis(analysis: StructuredPolicyAnalysis) -> str:
    parts: list[str] = []
    if analysis.data_sharing.advertisers.value == "true":
        parts.append("advertising sharing disclosed")
    elif analysis.data_sharing.advertisers.value == "not_mentioned":
        parts.append("advertising sharing not mentioned")
    if analysis.other.retention_period_clarity.value in ("unclear", "not_mentioned"):
        parts.append("retention period unclear or not mentioned")
    if analysis.data_usage.analytics.value == "true":
        parts.append("analytics usage disclosed")
    return "; ".join(parts) if parts else "Structured policy analysis completed"
