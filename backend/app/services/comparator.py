from dataclasses import dataclass
from typing import Literal

from app.schemas.policy import StructuredPolicyClaims

Confidence = Literal["low", "medium", "high"]


@dataclass
class DisclosureGap:
    rule_id: str
    summary: str
    detail: str
    confidence: Confidence


@dataclass
class ObservedBehavior:
    has_advertising_tracker: bool
    has_analytics_tracker: bool
    has_session_recording_tracker: bool
    third_party_cookie_count: int
    long_lived_cookie_count: int


def compare_policy_to_behavior(
    behavior: ObservedBehavior, claims: StructuredPolicyClaims
) -> list[DisclosureGap]:
    """Compares observed scan behavior against structured policy claims using
    deterministic rules. Uses neutral, evidence-backed language only — never
    a legal conclusion about what data was actually transmitted."""
    gaps: list[DisclosureGap] = []

    if behavior.has_advertising_tracker and claims.advertising_sharing == "not_mentioned":
        gaps.append(
            DisclosureGap(
                rule_id="GAP_ADVERTISING_NOT_MENTIONED",
                summary="Possible disclosure gap: advertising technology detected",
                detail=(
                    "An advertising tracking technology was detected on this site, but "
                    "advertising-related data sharing was not clearly identified in the "
                    "analyzed policy."
                ),
                confidence="medium",
            )
        )

    if behavior.has_session_recording_tracker and claims.browsing_activity != "disclosed":
        gaps.append(
            DisclosureGap(
                rule_id="GAP_SESSION_RECORDING_NOT_DISCLOSED",
                summary="Possible disclosure gap: session recording detected",
                detail=(
                    "A session-recording technology was detected, but browsing-activity "
                    "collection was not clearly disclosed in the analyzed policy."
                ),
                confidence="medium",
            )
        )

    if behavior.has_analytics_tracker and claims.analytics_usage == "not_mentioned":
        gaps.append(
            DisclosureGap(
                rule_id="GAP_ANALYTICS_NOT_MENTIONED",
                summary="Possible disclosure gap: analytics technology detected",
                detail=(
                    "An analytics tracking technology was detected, but analytics usage "
                    "was not clearly identified in the analyzed policy."
                ),
                confidence="low",
            )
        )

    if behavior.long_lived_cookie_count > 0 and claims.retention_period in ("not_mentioned", "unclear"):
        gaps.append(
            DisclosureGap(
                rule_id="GAP_RETENTION_UNCLEAR",
                summary="Possible disclosure gap: long-lived cookies without a clear retention period",
                detail=(
                    f"{behavior.long_lived_cookie_count} cookie(s) persist longer than one year, "
                    "but the analyzed policy did not clearly state a data retention period."
                ),
                confidence="medium",
            )
        )

    if behavior.third_party_cookie_count > 0 and claims.third_party_sharing != "disclosed":
        gaps.append(
            DisclosureGap(
                rule_id="GAP_THIRD_PARTY_NOT_DISCLOSED",
                summary="Possible disclosure gap: third-party cookies detected",
                detail=(
                    f"{behavior.third_party_cookie_count} third-party cookie(s) were detected, "
                    "but third-party data sharing was not clearly disclosed in the analyzed policy."
                ),
                confidence="low",
            )
        )

    return gaps
