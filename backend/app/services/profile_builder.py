"""Build enriched website profile fields for the public website."""

from app.models.finding import Finding
from app.models.policy_version import PolicyVersion
from app.models.scan import Scan
from app.models.website import Website
from app.repositories.scan_repository import latest_scan
from app.repositories.website_repository import list_websites
from app.schemas.website import (
    BehaviorPolicyFindingRead,
    CategoryRankRead,
    CookieSummaryRead,
    PositivePracticeRead,
    ScanContextRead,
    TrackerSummaryRead,
    Warning,
    WebsiteSummary,
)
from app.seed.constants import is_demo_domain, scan_source_label
from app.services.ranking import (
    build_rankings,
    category_display_name,
    category_rank_for_domain,
    is_rankable,
)


def category_rank_for_website(website: Website, db) -> CategoryRankRead:
    scan = latest_scan(db, website.id)
    rankable = is_rankable(website, scan)
    eligible: list[WebsiteSummary] = []

    for item in list_websites(db):
        item_scan = latest_scan(db, item.id)
        if not is_rankable(item, item_scan):
            continue
        eligible.append(
            WebsiteSummary(
                domain=item.domain,
                display_name=item.display_name,
                category=item.category,
                score=item.current_score if item.current_score is not None else (item_scan.score if item_scan else 0),
                grade=item.current_grade or (item_scan.grade if item_scan else "F"),  # type: ignore[arg-type]
                last_scanned_at=item.last_scanned_at or (item_scan.created_at if item_scan else item.created_at),
                is_demo=is_demo_domain(item.domain),
            )
        )

    rank, total = category_rank_for_domain(eligible, domain=website.domain, category=website.category)
    label = category_display_name(website.category)

    if not rankable:
        return CategoryRankRead(
            rank=None,
            total_in_category=total,
            category=website.category,
            category_label=label,
            is_rankable=False,
            message=(
                "Ranking unavailable: this website needs a recent scan with a valid score and enough "
                "evidence to compare against other sites in its category."
            ),
        )

    if rank is None or total == 0:
        return CategoryRankRead(
            rank=None,
            total_in_category=0,
            category=website.category,
            category_label=label,
            is_rankable=True,
            message=f"Not enough comparable {label} sites to calculate a category rank yet.",
        )

    return CategoryRankRead(
        rank=rank,
        total_in_category=total,
        category=website.category,
        category_label=label,
        is_rankable=True,
        message=None,
    )


def tracker_count_from_scan(scan: Scan | None) -> int:
    if not scan:
        return 0
    return len(scan.trackers or scan.raw_summary.get("trackers", []))


def cookie_summary_from_scan(scan: Scan | None) -> CookieSummaryRead | None:
    if not scan:
        return None
    summary = scan.cookie_summary
    if not summary:
        return None
    by_category = summary.get("by_category", {})
    return CookieSummaryRead(
        total=int(summary.get("total", 0)),
        by_category={key: int(value) for key, value in by_category.items()},
        third_party_count=int(summary.get("third_party_count", 0)),
        persistent_over_one_year_count=int(summary.get("persistent_over_one_year_count", 0)),
    )


def trackers_from_scan(scan: Scan | None) -> list[TrackerSummaryRead]:
    if not scan:
        return []
    trackers = scan.trackers or scan.raw_summary.get("trackers", [])
    return [
        TrackerSummaryRead(
            id=str(tracker.get("id", "")),
            name=str(tracker.get("name", "Unknown")),
            category=str(tracker.get("category", "other")),
        )
        for tracker in trackers
    ]


def scan_context_from_scan(scan: Scan | None) -> ScanContextRead | None:
    if not scan:
        return None
    return ScanContextRead(
        scanned_at=scan.created_at,
        extension_version=scan.extension_version,
        source=scan.source,
        source_label=scan_source_label(scan.source),
    )


def split_findings(findings: list[Finding], scanned_at) -> tuple[list[Warning], list[BehaviorPolicyFindingRead]]:
    warnings: list[Warning] = []
    behavior_findings: list[BehaviorPolicyFindingRead] = []

    for finding in findings:
        if finding.category == "policy_comparison":
            evidence = finding.evidence if isinstance(finding.evidence, dict) else {}
            behavior_findings.append(
                BehaviorPolicyFindingRead(
                    rule_id=finding.rule_id,
                    title=finding.title,
                    severity=finding.severity,
                    explanation=finding.description,
                    observed_evidence=str(evidence.get("observed", "")),
                    policy_evidence=str(evidence.get("policy", "")),
                    confidence=finding.confidence,
                    score_impact=finding.points_deducted,
                )
            )
        else:
            warnings.append(
                Warning(
                    id=finding.rule_id,
                    summary=finding.title,
                    detail=finding.description,
                    confidence=finding.confidence,
                    created_at=scanned_at,
                    severity=finding.severity,
                    category=finding.category,
                )
            )
    return warnings, behavior_findings


def positive_practices_from_scan(scan: Scan | None, policy: PolicyVersion | None) -> list[PositivePracticeRead]:
    if not scan:
        return []

    practices: list[PositivePracticeRead] = []
    raw = scan.raw_summary or {}
    policy_best = raw.get("policy_best")
    consent = raw.get("consent_banner", {})
    trackers = raw.get("trackers", [])
    advertising_trackers = [tracker for tracker in trackers if tracker.get("category") == "advertising"]
    signals = consent.get("signals", [])
    has_no_reject = any(signal.get("id") == "no_visible_reject" for signal in signals)

    if policy_best and policy_best.get("url"):
        practices.append(
            PositivePracticeRead(
                id="POSITIVE_POLICY_LINK",
                title="Privacy policy link discovered",
                description="A privacy policy link was found on the scanned page.",
            )
        )

    if consent.get("detected") and not has_no_reject:
        practices.append(
            PositivePracticeRead(
                id="POSITIVE_CONSENT_REJECT",
                title="Consent banner includes a reject path",
                description="The consent banner exposed a reject or manage-preferences option during the scan.",
            )
        )

    if not advertising_trackers:
        practices.append(
            PositivePracticeRead(
                id="POSITIVE_NO_AD_TRACKERS",
                title="No advertising trackers detected",
                description="No advertising trackers were detected during this scan.",
            )
        )

    if policy and policy.structured_analysis:
        advertisers = policy.structured_analysis.get("data_sharing", {}).get("advertisers", {})
        if advertisers.get("value") == "true" and advertising_trackers:
            practices.append(
                PositivePracticeRead(
                    id="POSITIVE_ADVERTISING_DISCLOSED",
                    title="Advertising sharing disclosed in policy",
                    description="The analyzed policy clearly mentions advertising-related sharing.",
                )
            )

    return practices
