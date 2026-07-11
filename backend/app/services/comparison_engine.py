from dataclasses import dataclass
from typing import Any

from app.models.finding import Finding
from app.models.scan import Scan
from app.models.website import Website
from app.repositories.website_repository import update_website_from_scan
from app.rules.comparison_rules import COMPARISON_RULES, ComparisonRuleDefinition
from app.schemas.comparison import ComparisonWarningRead
from app.schemas.structured_policy import PolicyFieldClaim, StructuredPolicyAnalysis
from app.services.scorer import grade_for_score

POLICY_COMPARISON_CATEGORY = "policy_comparison"


@dataclass
class ObservedBehavior:
    advertising_trackers: list[str]
    session_recording_trackers: list[str]
    analytics_trackers: list[str]
    third_party_cookie_count: int
    long_lived_cookie_count: int
    precise_location_observed: bool
    consent_banner_detected: bool
    consent_banner_signals: list[dict[str, Any]]
    trackers_before_consent: bool


@dataclass
class ComparisonWarning:
    rule_id: str
    title: str
    severity: str
    explanation: str
    observed_evidence: str
    policy_evidence: str
    confidence: str
    score_impact: int
    category: str

    def to_read(self) -> ComparisonWarningRead:
        return ComparisonWarningRead(
            rule_id=self.rule_id,
            title=self.title,
            severity=self.severity,  # type: ignore[arg-type]
            explanation=self.explanation,
            observed_evidence=self.observed_evidence,
            policy_evidence=self.policy_evidence,
            confidence=self.confidence,  # type: ignore[arg-type]
            score_impact=self.score_impact,
        )

    def to_finding(self, scan_id: int) -> Finding:
        return Finding(
            scan_id=scan_id,
            rule_id=self.rule_id,
            category=self.category,
            severity=self.severity,
            title=self.title,
            description=self.explanation,
            evidence={"observed": self.observed_evidence, "policy": self.policy_evidence},
            points_deducted=self.score_impact,
            confidence=self.confidence,
        )


def _claim_text(claim: PolicyFieldClaim) -> str:
    return claim.evidence.strip()


def _not_clearly_identified(claim: PolicyFieldClaim) -> bool:
    return claim.value in ("not_mentioned", "unclear")


def _clearly_identified(claim: PolicyFieldClaim) -> bool:
    return claim.value in ("true", "false")


def _warning_from_rule(
    rule: ComparisonRuleDefinition,
    *,
    observed_evidence: str,
    policy_evidence: str = "",
    confidence: str | None = None,
) -> ComparisonWarning:
    return ComparisonWarning(
        rule_id=rule.rule_id,
        title=rule.title,
        severity=rule.severity,
        explanation=rule.explanation,
        observed_evidence=observed_evidence,
        policy_evidence=policy_evidence or "Not clearly identified in the analyzed policy.",
        confidence=confidence or rule.confidence,
        score_impact=rule.score_impact,
        category=rule.category,
    )


def behavior_from_scan(scan: Scan) -> ObservedBehavior:
    raw = scan.raw_summary or {}
    trackers = raw.get("trackers", [])
    cookie_summary = raw.get("cookie_summary", {})
    consent = raw.get("consent_banner", {})

    advertising_trackers = [
        tracker.get("name") or tracker.get("id", "unknown")
        for tracker in trackers
        if tracker.get("category") == "advertising"
    ]
    session_recording_trackers = [
        tracker.get("name") or tracker.get("id", "unknown")
        for tracker in trackers
        if tracker.get("category") == "session_recording"
    ]
    analytics_trackers = [
        tracker.get("name") or tracker.get("id", "unknown")
        for tracker in trackers
        if tracker.get("category") == "analytics"
    ]

    third_party_cookie_count = int(cookie_summary.get("third_party_count", 0))
    long_lived_cookie_count = int(cookie_summary.get("persistent_over_one_year_count", 0))
    consent_signals = list(consent.get("signals", []))

    trackers_before_consent = bool(raw.get("trackers_before_consent", False))
    has_tracking = bool(advertising_trackers or session_recording_trackers or analytics_trackers)
    if not trackers_before_consent and has_tracking and not consent.get("detected"):
        trackers_before_consent = True
    if not trackers_before_consent and third_party_cookie_count > 0 and not consent.get("detected"):
        trackers_before_consent = True

    return ObservedBehavior(
        advertising_trackers=advertising_trackers,
        session_recording_trackers=session_recording_trackers,
        analytics_trackers=analytics_trackers,
        third_party_cookie_count=third_party_cookie_count,
        long_lived_cookie_count=long_lived_cookie_count,
        precise_location_observed=bool(raw.get("precise_location_observed", False)),
        consent_banner_detected=bool(consent.get("detected")),
        consent_banner_signals=consent_signals,
        trackers_before_consent=trackers_before_consent,
    )


def _evaluate_advertising_gap(
    behavior: ObservedBehavior, analysis: StructuredPolicyAnalysis
) -> ComparisonWarning | None:
    if not behavior.advertising_trackers:
        return None

    advertisers = analysis.data_sharing.advertisers
    advertising_usage = analysis.data_usage.advertising
    if _clearly_identified(advertisers) or _clearly_identified(advertising_usage):
        return None

    rule = COMPARISON_RULES["POLICY_GAP_ADVERTISING_NOT_MENTIONED"]
    observed = ", ".join(behavior.advertising_trackers)
    policy_bits = [
        text
        for text in (_claim_text(advertisers), _claim_text(advertising_usage))
        if text
    ]
    return _warning_from_rule(
        rule,
        observed_evidence=f"Detected advertising tracker(s): {observed}",
        policy_evidence="; ".join(policy_bits) if policy_bits else "Advertising sharing was not clearly identified.",
        confidence=_higher_confidence(advertisers.confidence, advertising_usage.confidence),
    )


def _evaluate_session_recording_gap(
    behavior: ObservedBehavior, analysis: StructuredPolicyAnalysis
) -> ComparisonWarning | None:
    if not behavior.session_recording_trackers:
        return None

    browsing = analysis.data_collected.browsing_activity
    if _clearly_identified(browsing):
        return None

    rule = COMPARISON_RULES["POLICY_GAP_SESSION_RECORDING_NOT_DISCLOSED"]
    return _warning_from_rule(
        rule,
        observed_evidence=f"Detected session-recording tracker(s): {', '.join(behavior.session_recording_trackers)}",
        policy_evidence=_claim_text(browsing) or "Browsing or interaction collection was not clearly identified.",
        confidence=browsing.confidence,
    )


def _evaluate_persistent_tracking_gap(
    behavior: ObservedBehavior, analysis: StructuredPolicyAnalysis
) -> ComparisonWarning | None:
    if behavior.long_lived_cookie_count <= 0 or behavior.third_party_cookie_count <= 0:
        return None

    retention = analysis.other.retention_period_clarity
    browsing = analysis.data_collected.browsing_activity
    device_ids = analysis.data_collected.device_identifiers
    if _clearly_identified(retention) and (_clearly_identified(browsing) or _clearly_identified(device_ids)):
        return None

    rule = COMPARISON_RULES["POLICY_GAP_PERSISTENT_TRACKING_NOT_DISCUSSED"]
    policy_bits = [
        text
        for text in (_claim_text(retention), _claim_text(browsing), _claim_text(device_ids))
        if text
    ]
    return _warning_from_rule(
        rule,
        observed_evidence=(
            f"{behavior.long_lived_cookie_count} long-lived cookie(s) and "
            f"{behavior.third_party_cookie_count} third-party cookie(s) detected"
        ),
        policy_evidence="; ".join(policy_bits) if policy_bits else "Persistent tracking was not clearly discussed.",
        confidence=retention.confidence,
    )


def _evaluate_precise_location_gap(
    behavior: ObservedBehavior, analysis: StructuredPolicyAnalysis
) -> ComparisonWarning | None:
    if not behavior.precise_location_observed:
        return None

    precise_location = analysis.data_collected.precise_location
    if _clearly_identified(precise_location):
        return None

    rule = COMPARISON_RULES["POLICY_GAP_PRECISE_LOCATION_NOT_MENTIONED"]
    return _warning_from_rule(
        rule,
        observed_evidence="Precise location permission or signal was observed during the scan.",
        policy_evidence=_claim_text(precise_location) or "Precise location collection was not clearly identified.",
        confidence=precise_location.confidence,
    )


def _evaluate_ai_training_notice(
    _behavior: ObservedBehavior, analysis: StructuredPolicyAnalysis
) -> ComparisonWarning | None:
    ai_training = analysis.data_usage.ai_or_model_training
    if ai_training.value != "true":
        return None

    rule = COMPARISON_RULES["POLICY_NOTICE_AI_TRAINING_DISCLOSED"]
    return _warning_from_rule(
        rule,
        observed_evidence="Could not verify AI or model training behavior from the scan alone.",
        policy_evidence=_claim_text(ai_training) or "Policy mentions AI or model training.",
        confidence=ai_training.confidence,
    )


def _evaluate_data_sale_notice(
    _behavior: ObservedBehavior, analysis: StructuredPolicyAnalysis
) -> ComparisonWarning | None:
    sale = analysis.data_sharing.sale_of_data
    advertisers = analysis.data_sharing.advertisers
    if sale.value != "true" and advertisers.value != "true":
        return None

    rule = COMPARISON_RULES["POLICY_NOTICE_DATA_SALE_OR_AD_SHARING"]
    policy_bits = [text for text in (_claim_text(sale), _claim_text(advertisers)) if text]
    return _warning_from_rule(
        rule,
        observed_evidence="Policy language was reviewed for sale or advertising sharing disclosures.",
        policy_evidence="; ".join(policy_bits) if policy_bits else "Policy allows sale or advertising sharing.",
        confidence=_higher_confidence(sale.confidence, advertisers.confidence),
    )


def _evaluate_retention_unclear(
    behavior: ObservedBehavior, analysis: StructuredPolicyAnalysis
) -> ComparisonWarning | None:
    retention = analysis.other.retention_period_clarity
    if not _not_clearly_identified(retention):
        return None
    if behavior.long_lived_cookie_count <= 0 and retention.value == "not_mentioned":
        return None

    rule = COMPARISON_RULES["POLICY_GAP_RETENTION_UNCLEAR"]
    observed = (
        f"{behavior.long_lived_cookie_count} long-lived cookie(s) detected"
        if behavior.long_lived_cookie_count > 0
        else "Retention language in the policy was reviewed."
    )
    return _warning_from_rule(
        rule,
        observed_evidence=observed,
        policy_evidence=_claim_text(retention) or "Retention period was not clearly identified.",
        confidence=retention.confidence,
    )


def _evaluate_no_deletion_right(
    _behavior: ObservedBehavior, analysis: StructuredPolicyAnalysis
) -> ComparisonWarning | None:
    deletion = analysis.user_rights.deletion
    if _clearly_identified(deletion):
        return None

    rule = COMPARISON_RULES["POLICY_GAP_NO_DELETION_RIGHT"]
    return _warning_from_rule(
        rule,
        observed_evidence="No deletion right was clearly identified in the analyzed policy.",
        policy_evidence=_claim_text(deletion) or "Deletion right was not clearly identified.",
        confidence=deletion.confidence,
    )


def _evaluate_consent_no_reject(behavior: ObservedBehavior, _analysis: StructuredPolicyAnalysis) -> ComparisonWarning | None:
    if not behavior.consent_banner_detected:
        return None

    has_no_reject_signal = any(
        signal.get("id") == "no_visible_reject" for signal in behavior.consent_banner_signals
    )
    if not has_no_reject_signal:
        return None

    rule = COMPARISON_RULES["CONSENT_GAP_NO_VISIBLE_REJECT"]
    signal_text = next(
        (
            signal.get("description", "")
            for signal in behavior.consent_banner_signals
            if signal.get("id") == "no_visible_reject"
        ),
        "No visible reject option detected on the consent banner.",
    )
    return _warning_from_rule(
        rule,
        observed_evidence=signal_text,
        policy_evidence="Consent banner behavior could not be verified against policy text.",
        confidence="high",
    )


def _evaluate_trackers_before_consent(
    behavior: ObservedBehavior, _analysis: StructuredPolicyAnalysis
) -> ComparisonWarning | None:
    if not behavior.trackers_before_consent:
        return None

    rule = COMPARISON_RULES["CONSENT_GAP_TRACKERS_BEFORE_CONSENT"]
    tracker_names = behavior.advertising_trackers + behavior.session_recording_trackers + behavior.analytics_trackers
    observed = (
        f"Tracking observed before consent could be verified: {', '.join(tracker_names)}"
        if tracker_names
        else "Third-party or tracking signals were observed before a consent choice could be verified."
    )
    return _warning_from_rule(
        rule,
        observed_evidence=observed,
        policy_evidence="Could not verify that consent was collected before tracking began.",
        confidence="medium",
    )


def _confidence_rank(value: str) -> int:
    return {"low": 0, "medium": 1, "high": 2}.get(value, 0)


def _higher_confidence(left: str, right: str) -> str:
    return left if _confidence_rank(left) >= _confidence_rank(right) else right


_RULE_EVALUATORS = [
    _evaluate_advertising_gap,
    _evaluate_session_recording_gap,
    _evaluate_persistent_tracking_gap,
    _evaluate_precise_location_gap,
    _evaluate_ai_training_notice,
    _evaluate_data_sale_notice,
    _evaluate_retention_unclear,
    _evaluate_no_deletion_right,
    _evaluate_consent_no_reject,
    _evaluate_trackers_before_consent,
]


def compare_policy_to_behavior(
    behavior: ObservedBehavior,
    analysis: StructuredPolicyAnalysis,
) -> list[ComparisonWarning]:
    warnings: list[ComparisonWarning] = []
    for evaluate in _RULE_EVALUATORS:
        warning = evaluate(behavior, analysis)
        if warning is not None:
            warnings.append(warning)
    return warnings


def recalculate_scan_score(scan: Scan) -> tuple[int, str]:
    total_deductions = sum(finding.points_deducted for finding in scan.findings)
    score = max(0, 100 - total_deductions)
    return score, grade_for_score(score)


def apply_comparison_to_scan(scan: Scan, website: Website, warnings: list[ComparisonWarning]) -> tuple[int, str]:
    scan.findings = [finding for finding in scan.findings if finding.category != POLICY_COMPARISON_CATEGORY]
    for warning in warnings:
        scan.findings.append(warning.to_finding(scan.id))

    score, grade = recalculate_scan_score(scan)
    scan.score = score
    scan.grade = grade
    update_website_from_scan(website, score, grade, scan.created_at)
    return score, grade
