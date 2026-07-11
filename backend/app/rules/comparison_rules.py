from dataclasses import dataclass
from typing import Literal

Severity = Literal["low", "medium", "high"]
Confidence = Literal["low", "medium", "high"]


@dataclass(frozen=True)
class ComparisonRuleDefinition:
    rule_id: str
    category: str
    severity: Severity
    title: str
    explanation: str
    score_impact: int
    confidence: Confidence


COMPARISON_RULES: dict[str, ComparisonRuleDefinition] = {
    "POLICY_GAP_ADVERTISING_NOT_MENTIONED": ComparisonRuleDefinition(
        rule_id="POLICY_GAP_ADVERTISING_NOT_MENTIONED",
        category="policy_comparison",
        severity="high",
        title="Possible disclosure gap: advertising technology detected",
        explanation=(
            "An advertising tracking technology was detected on this site, but "
            "advertising-related sharing was not clearly identified in the analyzed policy."
        ),
        score_impact=12,
        confidence="medium",
    ),
    "POLICY_GAP_SESSION_RECORDING_NOT_DISCLOSED": ComparisonRuleDefinition(
        rule_id="POLICY_GAP_SESSION_RECORDING_NOT_DISCLOSED",
        category="policy_comparison",
        severity="high",
        title="Possible disclosure gap: session recording detected",
        explanation=(
            "A session-recording technology was detected, but browsing or interaction "
            "collection was not clearly identified in the analyzed policy."
        ),
        score_impact=12,
        confidence="medium",
    ),
    "POLICY_GAP_PERSISTENT_TRACKING_NOT_DISCUSSED": ComparisonRuleDefinition(
        rule_id="POLICY_GAP_PERSISTENT_TRACKING_NOT_DISCUSSED",
        category="policy_comparison",
        severity="medium",
        title="Possible disclosure gap: long-lived third-party cookies without clear discussion",
        explanation=(
            "Long-lived third-party cookies were detected, but persistent tracking or "
            "retention was not clearly discussed in the analyzed policy."
        ),
        score_impact=10,
        confidence="medium",
    ),
    "POLICY_GAP_PRECISE_LOCATION_NOT_MENTIONED": ComparisonRuleDefinition(
        rule_id="POLICY_GAP_PRECISE_LOCATION_NOT_MENTIONED",
        category="policy_comparison",
        severity="high",
        title="Possible disclosure gap: precise location observed",
        explanation=(
            "Precise location access was observed, but precise location collection was "
            "not clearly identified in the analyzed policy."
        ),
        score_impact=10,
        confidence="medium",
    ),
    "POLICY_NOTICE_AI_TRAINING_DISCLOSED": ComparisonRuleDefinition(
        rule_id="POLICY_NOTICE_AI_TRAINING_DISCLOSED",
        category="policy_comparison",
        severity="low",
        title="Policy mentions AI or model training",
        explanation=(
            "The analyzed policy includes language about AI or model training. "
            "This is noted for transparency and could not verify on-page behavior."
        ),
        score_impact=3,
        confidence="medium",
    ),
    "POLICY_NOTICE_DATA_SALE_OR_AD_SHARING": ComparisonRuleDefinition(
        rule_id="POLICY_NOTICE_DATA_SALE_OR_AD_SHARING",
        category="policy_comparison",
        severity="low",
        title="Policy allows data sale or advertising sharing",
        explanation=(
            "The analyzed policy indicates that data sale or advertising-related sharing "
            "may occur. This is noted for transparency."
        ),
        score_impact=3,
        confidence="medium",
    ),
    "POLICY_GAP_RETENTION_UNCLEAR": ComparisonRuleDefinition(
        rule_id="POLICY_GAP_RETENTION_UNCLEAR",
        category="policy_comparison",
        severity="medium",
        title="Possible disclosure gap: retention period not clear",
        explanation=(
            "The analyzed policy did not clearly state a data retention period, or the "
            "retention language was ambiguous."
        ),
        score_impact=8,
        confidence="medium",
    ),
    "POLICY_GAP_NO_DELETION_RIGHT": ComparisonRuleDefinition(
        rule_id="POLICY_GAP_NO_DELETION_RIGHT",
        category="policy_comparison",
        severity="medium",
        title="Possible disclosure gap: deletion right not identified",
        explanation=(
            "A right to request deletion was not clearly identified in the analyzed policy."
        ),
        score_impact=8,
        confidence="medium",
    ),
    "CONSENT_GAP_NO_VISIBLE_REJECT": ComparisonRuleDefinition(
        rule_id="CONSENT_GAP_NO_VISIBLE_REJECT",
        category="policy_comparison",
        severity="high",
        title="Possible consent concern: no visible reject option",
        explanation=(
            "A consent banner was detected without a clearly visible reject option. "
            "This could not verify whether all choices were equally accessible."
        ),
        score_impact=10,
        confidence="high",
    ),
    "CONSENT_GAP_TRACKERS_BEFORE_CONSENT": ComparisonRuleDefinition(
        rule_id="CONSENT_GAP_TRACKERS_BEFORE_CONSENT",
        category="policy_comparison",
        severity="high",
        title="Possible consent concern: trackers detected before a consent choice",
        explanation=(
            "Tracking technologies or third-party cookies were observed before a clear "
            "consent choice could be verified."
        ),
        score_impact=12,
        confidence="medium",
    ),
}
