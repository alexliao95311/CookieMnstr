from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.policy_version import PolicyVersion
from app.models.scan import Scan
from app.models.website import Website
from app.repositories.policy_repository import latest_policy_version, policy_history
from app.repositories.scan_repository import latest_scan, score_history
from app.repositories.website_repository import get_by_domain, list_websites
from app.schemas.comparison import CompareWebsiteResponse
from app.schemas.finding import FindingRead
from app.schemas.policy_history import PolicyHistoryEvent, PolicyHistoryResponse
from app.schemas.website import (
    HomePageData,
    PolicyChangeSummary,
    ScoreBreakdown,
    ScoreHistoryPoint,
    WebsiteProfile,
    WebsiteSummary,
)
from app.seed.constants import is_demo_domain
from app.services.comparison_engine import (
    apply_comparison_to_scan,
    behavior_from_scan,
    compare_policy_to_behavior,
)
from app.services.profile_builder import (
    category_rank_for_website,
    cookie_summary_from_scan,
    positive_practices_from_scan,
    scan_context_from_scan,
    split_findings,
    tracker_count_from_scan,
    trackers_from_scan,
)
from app.services.policy_change_comparator import compare_structured_policies, has_meaningful_changes
from app.services.ranking import build_rankings, is_rankable
from app.services.score_history import score_history_from_repository
from app.services.automated_scan_ingest import persist_automated_scan
from app.services.automated_scanner import (
    BrowserUnavailableError,
    DomainNotAllowedError,
    ScanTimeoutError,
    run_public_website_scan,
)
from app.utils.domain import InvalidDomainError, validate_domain

router = APIRouter()


def _analysis_from_stored(data: dict):
    from app.schemas.structured_policy import StructuredPolicyAnalysis

    clean = {key: value for key, value in data.items() if key != "summary"}
    return StructuredPolicyAnalysis.model_validate(clean)


def _stored_analysis_is_complete(data: dict) -> bool:
    if not data:
        return False
    try:
        _analysis_from_stored(data)
        return True
    except Exception:
        return False


def _eligible_summaries(db: Session) -> list[WebsiteSummary]:
    summaries: list[WebsiteSummary] = []
    for website in list_websites(db):
        scan = latest_scan(db, website.id)
        if not is_rankable(website, scan):
            continue
        summaries.append(_to_summary(website, scan))
    return summaries


def _score_trend_entries(db: Session) -> tuple[list[dict], list[dict]]:
    improved: list[dict] = []
    declined: list[dict] = []
    for website in list_websites(db):
        scans = score_history(db, website.id)
        if len(scans) < 2:
            continue
        latest = scans[-1]
        previous = scans[-2]
        delta = latest.score - previous.score
        if delta == 0:
            continue
        entry = {
            "domain": website.domain,
            "displayName": website.display_name,
            "score": latest.score,
            "previousScore": previous.score,
            "scoreChange": delta,
            "isDemo": is_demo_domain(website.domain),
        }
        if delta > 0:
            improved.append(entry)
        else:
            declined.append(entry)
    improved.sort(key=lambda item: item["scoreChange"], reverse=True)
    declined.sort(key=lambda item: item["scoreChange"])
    return improved[:6], declined[:6]


def _policy_history_events(versions: list[PolicyVersion]) -> list[PolicyHistoryEvent]:
    events: list[PolicyHistoryEvent] = []
    for index, version in enumerate(versions):
        if index == 0:
            continue
        previous = versions[index - 1]
        previous_analysis = {k: v for k, v in previous.structured_analysis.items() if k != "summary"}
        current_analysis = {k: v for k, v in version.structured_analysis.items() if k != "summary"}
        changes = compare_structured_policies(previous_analysis, current_analysis)
        if not has_meaningful_changes(changes):
            continue
        events.append(
            PolicyHistoryEvent(
                version_id=version.id,
                created_at=version.created_at.isoformat(),
                policy_url=version.policy_url,
                content_hash=version.content_hash,
                changes=changes,
                meaningful=True,
            )
        )
    return events


def _to_summary(website: Website, scan: Scan | None) -> WebsiteSummary:
    score = website.current_score if website.current_score is not None else (scan.score if scan else 0)
    grade = website.current_grade or (scan.grade if scan else "F")
    last_scanned_at = website.last_scanned_at or (scan.created_at if scan else website.created_at)
    return WebsiteSummary(
        domain=website.domain,
        display_name=website.display_name,
        category=website.category,
        score=score,
        grade=grade,  # type: ignore[arg-type]
        last_scanned_at=last_scanned_at,
        is_demo=is_demo_domain(website.domain),
    )


def _to_profile(
    website: Website,
    scan: Scan | None,
    policy: PolicyVersion | None,
    db: Session,
) -> WebsiteProfile:
    summary = _to_summary(website, scan)
    findings = scan.findings if scan else []
    warnings, behavior_findings = split_findings(findings, scan.created_at if scan else website.created_at)

    breakdown = ScoreBreakdown(
        starting_score=100,
        deductions=[FindingRead.model_validate(f) for f in findings],
        final_score=summary.score,
        grade=summary.grade,
    )

    return WebsiteProfile(
        **summary.model_dump(),
        category_rank=category_rank_for_website(website, db),
        tracker_count=tracker_count_from_scan(scan),
        score_breakdown=breakdown,
        warnings=warnings,
        positive_practices=positive_practices_from_scan(scan, policy),
        behavior_policy_findings=behavior_findings,
        cookie_summary=cookie_summary_from_scan(scan),
        trackers=trackers_from_scan(scan),
        scan_context=scan_context_from_scan(scan),
        policy_url=scan.policy_url if scan else (policy.policy_url if policy else None),
        policy_summary=policy.structured_analysis.get("summary") if policy else None,
    )


@router.get("/api/home", response_model=HomePageData)
def home_page(db: Session = Depends(get_db)) -> HomePageData:
    websites = [website for website in list_websites(db) if latest_scan(db, website.id) is not None]
    summaries = [_to_summary(website, latest_scan(db, website.id)) for website in websites]
    recently_analyzed = sorted(summaries, key=lambda item: item.last_scanned_at, reverse=True)[:6]
    eligible = _eligible_summaries(db)
    top_ranked_entries = build_rankings(eligible)[:6]
    top_ranked = []
    for entry in top_ranked_entries:
        website = get_by_domain(db, entry.website.domain)
        scan = latest_scan(db, website.id) if website else None
        top_ranked.append(
            {
                **entry.website.model_dump(by_alias=True),
                "rank": entry.rank,
                "trackerCount": tracker_count_from_scan(scan),
            }
        )

    recent_policy_changes: list[PolicyChangeSummary] = []
    for website in websites:
        versions = policy_history(db, website.id)
        if not versions:
            continue
        latest_version = versions[-1]
        recent_policy_changes.append(
            PolicyChangeSummary(
                domain=website.domain,
                display_name=website.display_name,
                policy_url=latest_version.policy_url,
                summary=latest_version.structured_analysis.get("summary", "Policy updated"),
                changed_at=latest_version.created_at,
                is_demo=is_demo_domain(website.domain),
            )
        )
    recent_policy_changes.sort(key=lambda item: item.changed_at, reverse=True)
    recently_improved, recently_declined = _score_trend_entries(db)

    return HomePageData(
        recently_analyzed=recently_analyzed,
        top_ranked=top_ranked,
        recent_policy_changes=recent_policy_changes[:6],
        recently_improved=recently_improved,
        recently_declined=recently_declined,
    )


@router.get("/api/websites", response_model=list[WebsiteSummary])
def search_websites(q: str | None = Query(default=None), db: Session = Depends(get_db)) -> list[WebsiteSummary]:
    websites = list_websites(db, query=q)
    return [_to_summary(website, latest_scan(db, website.id)) for website in websites]


@router.get("/api/websites/{domain}", response_model=WebsiteProfile)
def get_website_profile(domain: str, db: Session = Depends(get_db)) -> WebsiteProfile:
    try:
        normalized_domain = validate_domain(domain)
    except InvalidDomainError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    website = get_by_domain(db, normalized_domain)
    if not website:
        raise HTTPException(status_code=404, detail=f"No website found for domain {normalized_domain}")

    scan = latest_scan(db, website.id)
    policy = latest_policy_version(db, website.id)
    return _to_profile(website, scan, policy, db)


@router.post("/api/websites/{domain}/scan", response_model=WebsiteProfile)
async def scan_website_live(domain: str, db: Session = Depends(get_db)) -> WebsiteProfile:
    """Run a live automated scan of a public website and return the resulting profile."""
    try:
        normalized_domain = validate_domain(domain)
    except InvalidDomainError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    try:
        result = await run_public_website_scan(normalized_domain)
    except BrowserUnavailableError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except DomainNotAllowedError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except ScanTimeoutError as exc:
        raise HTTPException(status_code=504, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Live scan of https://{normalized_domain} failed: {exc}",
        ) from exc

    scan = persist_automated_scan(db, result)
    website = get_by_domain(db, normalized_domain)
    if not website:
        raise HTTPException(status_code=500, detail="Scan completed but website record was not found")
    policy = latest_policy_version(db, website.id)
    return _to_profile(website, scan, policy, db)


@router.get("/api/websites/{domain}/scans")
def get_website_scans(domain: str, db: Session = Depends(get_db)) -> list[dict]:
    try:
        normalized_domain = validate_domain(domain)
    except InvalidDomainError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    website = get_by_domain(db, normalized_domain)
    if not website:
        raise HTTPException(status_code=404, detail=f"No website found for domain {normalized_domain}")
    return [
        {"id": scan.id, "created_at": scan.created_at, "score": scan.score, "grade": scan.grade}
        for scan in score_history(db, website.id)
    ]


@router.get("/api/websites/{domain}/score-history", response_model=list[ScoreHistoryPoint])
def get_score_history(domain: str, db: Session = Depends(get_db)) -> list[ScoreHistoryPoint]:
    try:
        normalized_domain = validate_domain(domain)
    except InvalidDomainError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    website = get_by_domain(db, normalized_domain)
    if not website:
        raise HTTPException(status_code=404, detail=f"No website found for domain {normalized_domain}")
    return [
        ScoreHistoryPoint(scanned_at=scanned_at, score=score)
        for scanned_at, score in score_history_from_repository(db, website.id)
    ]


@router.get("/api/websites/{domain}/policy-history", response_model=PolicyHistoryResponse)
def get_policy_history(domain: str, db: Session = Depends(get_db)) -> PolicyHistoryResponse:
    try:
        normalized_domain = validate_domain(domain)
    except InvalidDomainError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    website = get_by_domain(db, normalized_domain)
    if not website:
        raise HTTPException(status_code=404, detail=f"No website found for domain {normalized_domain}")
    versions = policy_history(db, website.id)
    return PolicyHistoryResponse(
        domain=normalized_domain,
        events=_policy_history_events(versions),
    )


@router.post("/api/websites/{domain}/compare", response_model=CompareWebsiteResponse)
def compare_website(domain: str, db: Session = Depends(get_db)) -> CompareWebsiteResponse:
    try:
        normalized_domain = validate_domain(domain)
    except InvalidDomainError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    website = get_by_domain(db, normalized_domain)
    if not website:
        raise HTTPException(status_code=404, detail=f"No website found for domain {normalized_domain}")

    scan = latest_scan(db, website.id)
    policy = latest_policy_version(db, website.id)
    if not scan or not policy or not _stored_analysis_is_complete(policy.structured_analysis):
        raise HTTPException(
            status_code=409,
            detail="A scan and an analyzed policy are both required before comparing behavior to policy",
        )

    analysis = _analysis_from_stored(policy.structured_analysis)
    behavior = behavior_from_scan(scan)
    warnings = compare_policy_to_behavior(behavior, analysis)
    score, grade = apply_comparison_to_scan(scan, website, warnings)

    db.commit()
    db.refresh(scan)

    return CompareWebsiteResponse(
        domain=normalized_domain,
        warnings=[warning.to_read() for warning in warnings],
        score=score,
        grade=grade,
        findings_saved=len(warnings),
    )
