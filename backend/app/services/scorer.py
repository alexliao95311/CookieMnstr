from app.schemas.finding import FindingRead
from app.schemas.scan import ConsentBannerIn, CookieSummaryIn, DetectedTrackerIn, PolicyCandidateIn

CATEGORY_CAPS = {
    "trackers": 30,
    "cookies": 25,
    "consent_banner": 20,
    "transparency": 15,
    "security": 10,
}


def _cap(points: int, cap: int, used: int) -> int:
    return max(0, min(points, cap - used))


def score_trackers(trackers: list[DetectedTrackerIn]) -> list[FindingRead]:
    findings: list[FindingRead] = []
    used = 0

    advertising = [t for t in trackers if t.category == "advertising"]
    if advertising:
        points = _cap(len(advertising) * 3, CATEGORY_CAPS["trackers"], used)
        used += points
        findings.append(
            FindingRead(
                rule_id="TRACKER_ADVERTISING",
                points=points,
                explanation=f"{len(advertising)} advertising tracker(s) detected",
                evidence=", ".join(t.name for t in advertising),
                confidence="high",
            )
        )

    session_recording = [t for t in trackers if t.category == "session_recording"]
    if session_recording:
        points = _cap(len(session_recording) * 5, CATEGORY_CAPS["trackers"], used)
        used += points
        findings.append(
            FindingRead(
                rule_id="TRACKER_SESSION_RECORDING",
                points=points,
                explanation=f"{len(session_recording)} session-recording tracker(s) detected",
                evidence=", ".join(t.name for t in session_recording),
                confidence="high",
            )
        )

    analytics = [t for t in trackers if t.category == "analytics"]
    if analytics:
        points = _cap(len(analytics) * 1, CATEGORY_CAPS["trackers"], used)
        used += points
        findings.append(
            FindingRead(
                rule_id="TRACKER_ANALYTICS",
                points=points,
                explanation=f"{len(analytics)} analytics tracker(s) detected",
                evidence=", ".join(t.name for t in analytics),
                confidence="medium",
            )
        )

    return findings


def score_cookies(summary: CookieSummaryIn) -> list[FindingRead]:
    findings: list[FindingRead] = []
    used = 0

    advertising_count = summary.by_category.get("advertising", 0)
    if advertising_count:
        points = _cap(advertising_count * 2, CATEGORY_CAPS["cookies"], used)
        used += points
        findings.append(
            FindingRead(
                rule_id="COOKIE_ADVERTISING",
                points=points,
                explanation=f"{advertising_count} advertising cookie(s) found",
                evidence=f"{advertising_count} cookies classified as advertising",
                confidence="high",
            )
        )

    if summary.persistent_over_one_year_count:
        points = _cap(summary.persistent_over_one_year_count * 3, CATEGORY_CAPS["cookies"], used)
        used += points
        findings.append(
            FindingRead(
                rule_id="COOKIE_LONG_LIVED",
                points=points,
                explanation=f"{summary.persistent_over_one_year_count} cookie(s) persist longer than one year",
                evidence=f"{summary.persistent_over_one_year_count} cookies with expiration over 365 days",
                confidence="high",
            )
        )

    if summary.insecure_count:
        points = _cap(summary.insecure_count * 2, CATEGORY_CAPS["cookies"], used)
        used += points
        findings.append(
            FindingRead(
                rule_id="COOKIE_INSECURE",
                points=points,
                explanation=f"{summary.insecure_count} cookie(s) missing the Secure flag",
                evidence=f"{summary.insecure_count} cookies without Secure",
                confidence="medium",
            )
        )

    return findings


def score_consent_banner(banner: ConsentBannerIn) -> list[FindingRead]:
    if not banner.detected:
        return [
            FindingRead(
                rule_id="CONSENT_BANNER_MISSING",
                points=_cap(8, CATEGORY_CAPS["consent_banner"], 0),
                explanation="No cookie consent banner was detected",
                evidence="No dialog or overlay matching consent-banner heuristics was found",
                confidence="low",
            )
        ]

    findings: list[FindingRead] = []
    used = 0
    for signal in banner.signals:
        weight = {"high": 8, "medium": 5, "low": 2}[signal.severity]
        points = _cap(weight, CATEGORY_CAPS["consent_banner"], used)
        used += points
        findings.append(
            FindingRead(
                rule_id=f"CONSENT_BANNER_{signal.id.upper()}",
                points=points,
                explanation=signal.description,
                evidence=signal.description,
                confidence="high" if signal.severity == "high" else "medium",
            )
        )
    return findings


def score_transparency(policy_best: PolicyCandidateIn | None) -> list[FindingRead]:
    if policy_best is None:
        return [
            FindingRead(
                rule_id="TRANSPARENCY_NO_POLICY",
                points=_cap(15, CATEGORY_CAPS["transparency"], 0),
                explanation="No privacy policy link could be discovered",
                evidence="No matching link found for privacy, cookie, or terms policies",
                confidence="medium",
            )
        ]
    if policy_best.score < 40:
        return [
            FindingRead(
                rule_id="TRANSPARENCY_WEAK_POLICY_LINK",
                points=_cap(6, CATEGORY_CAPS["transparency"], 0),
                explanation="The discovered policy link had a low confidence score",
                evidence=f"Best candidate: {policy_best.url} (score {policy_best.score})",
                confidence="low",
            )
        ]
    return []


def grade_for_score(score: int) -> str:
    if score >= 90:
        return "A"
    if score >= 80:
        return "B"
    if score >= 70:
        return "C"
    if score >= 60:
        return "D"
    return "F"


def compute_score(
    trackers: list[DetectedTrackerIn],
    cookie_summary: CookieSummaryIn,
    consent_banner: ConsentBannerIn,
    policy_best: PolicyCandidateIn | None,
) -> tuple[int, str, list[FindingRead]]:
    findings = [
        *score_trackers(trackers),
        *score_cookies(cookie_summary),
        *score_consent_banner(consent_banner),
        *score_transparency(policy_best),
    ]
    final_score = max(0, 100 - sum(f.points for f in findings))
    return final_score, grade_for_score(final_score), findings
