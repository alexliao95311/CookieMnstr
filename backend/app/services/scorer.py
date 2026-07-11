from app.schemas.finding import FindingRead
from app.schemas.scan import ConsentBannerIn, CookieSummaryIn, DetectedTrackerIn, PolicyCandidateIn

CATEGORY_CAPS = {
    "trackers": 30,
    "cookies": 25,
    "consent_banner": 20,
    "transparency": 15,
    "security": 10,
}


def _finding(
    *,
    rule_id: str,
    category: str,
    severity: str,
    title: str,
    description: str,
    evidence: str,
    points: int,
    confidence: str,
) -> FindingRead:
    return FindingRead(
        rule_id=rule_id,
        category=category,
        severity=severity,  # type: ignore[arg-type]
        title=title,
        description=description,
        evidence={"summary": evidence},
        points_deducted=points,
        confidence=confidence,  # type: ignore[arg-type]
    )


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
            _finding(
                rule_id="TRACKER_ADVERTISING",
                category="trackers",
                severity="high",
                title=f"{len(advertising)} advertising tracker(s) detected",
                description=f"{len(advertising)} advertising tracker(s) detected",
                evidence=", ".join(t.name for t in advertising),
                points=points,
                confidence="high",
            )
        )

    session_recording = [t for t in trackers if t.category == "session_recording"]
    if session_recording:
        points = _cap(len(session_recording) * 5, CATEGORY_CAPS["trackers"], used)
        used += points
        findings.append(
            _finding(
                rule_id="TRACKER_SESSION_RECORDING",
                category="trackers",
                severity="high",
                title=f"{len(session_recording)} session-recording tracker(s) detected",
                description=f"{len(session_recording)} session-recording tracker(s) detected",
                evidence=", ".join(t.name for t in session_recording),
                points=points,
                confidence="high",
            )
        )

    analytics = [t for t in trackers if t.category == "analytics"]
    if analytics:
        points = _cap(len(analytics) * 1, CATEGORY_CAPS["trackers"], used)
        used += points
        findings.append(
            _finding(
                rule_id="TRACKER_ANALYTICS",
                category="trackers",
                severity="medium",
                title=f"{len(analytics)} analytics tracker(s) detected",
                description=f"{len(analytics)} analytics tracker(s) detected",
                evidence=", ".join(t.name for t in analytics),
                points=points,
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
            _finding(
                rule_id="COOKIE_ADVERTISING",
                category="cookies",
                severity="high",
                title=f"{advertising_count} advertising cookie(s) found",
                description=f"{advertising_count} advertising cookie(s) found",
                evidence=f"{advertising_count} cookies classified as advertising",
                points=points,
                confidence="high",
            )
        )

    if summary.persistent_over_one_year_count:
        points = _cap(summary.persistent_over_one_year_count * 3, CATEGORY_CAPS["cookies"], used)
        used += points
        findings.append(
            _finding(
                rule_id="COOKIE_LONG_LIVED",
                category="cookies",
                severity="high",
                title=f"{summary.persistent_over_one_year_count} cookie(s) persist longer than one year",
                description=f"{summary.persistent_over_one_year_count} cookie(s) persist longer than one year",
                evidence=f"{summary.persistent_over_one_year_count} cookies with expiration over 365 days",
                points=points,
                confidence="high",
            )
        )

    if summary.insecure_count:
        points = _cap(summary.insecure_count * 2, CATEGORY_CAPS["cookies"], used)
        used += points
        findings.append(
            _finding(
                rule_id="COOKIE_INSECURE",
                category="cookies",
                severity="medium",
                title=f"{summary.insecure_count} cookie(s) missing the Secure flag",
                description=f"{summary.insecure_count} cookie(s) missing the Secure flag",
                evidence=f"{summary.insecure_count} cookies without Secure",
                points=points,
                confidence="medium",
            )
        )

    return findings


def score_consent_banner(banner: ConsentBannerIn) -> list[FindingRead]:
    if not banner.detected:
        return [
            _finding(
                rule_id="CONSENT_BANNER_MISSING",
                category="consent_banner",
                severity="low",
                title="No cookie consent banner was detected",
                description="No cookie consent banner was detected",
                evidence="No dialog or overlay matching consent-banner heuristics was found",
                points=_cap(8, CATEGORY_CAPS["consent_banner"], 0),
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
            _finding(
                rule_id=f"CONSENT_BANNER_{signal.id.upper()}",
                category="consent_banner",
                severity=signal.severity,
                title=signal.description,
                description=signal.description,
                evidence=signal.description,
                points=points,
                confidence="high" if signal.severity == "high" else "medium",
            )
        )
    return findings


def score_transparency(policy_best: PolicyCandidateIn | None) -> list[FindingRead]:
    if policy_best is None:
        return [
            _finding(
                rule_id="TRANSPARENCY_NO_POLICY",
                category="transparency",
                severity="medium",
                title="No privacy policy link could be discovered",
                description="No privacy policy link could be discovered",
                evidence="No matching link found for privacy, cookie, or terms policies",
                points=_cap(15, CATEGORY_CAPS["transparency"], 0),
                confidence="medium",
            )
        ]
    if policy_best.score < 40:
        return [
            _finding(
                rule_id="TRANSPARENCY_WEAK_POLICY_LINK",
                category="transparency",
                severity="low",
                title="The discovered policy link had a low confidence score",
                description="The discovered policy link had a low confidence score",
                evidence=f"Best candidate: {policy_best.url} (score {policy_best.score})",
                points=_cap(6, CATEGORY_CAPS["transparency"], 0),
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
    final_score = max(0, 100 - sum(f.points_deducted for f in findings))
    return final_score, grade_for_score(final_score), findings
