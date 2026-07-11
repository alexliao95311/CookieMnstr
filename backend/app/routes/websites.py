from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.scan import Scan
from app.models.website import Website
from app.repositories.policy_repository import latest_policy_version, policy_history
from app.repositories.scan_repository import latest_scan, score_history
from app.repositories.website_repository import get_by_domain, list_websites
from app.schemas.finding import FindingRead
from app.schemas.policy import PolicyVersionRead
from app.schemas.website import ScoreBreakdown, ScoreHistoryPoint, Warning, WebsiteProfile, WebsiteSummary

router = APIRouter()


def _to_summary(website: Website, scan: Scan | None) -> WebsiteSummary:
    return WebsiteSummary(
        domain=website.domain,
        display_name=website.display_name,
        category=website.category,
        score=scan.final_score if scan else 0,
        grade=scan.grade if scan else "F",
        last_scanned_at=scan.scanned_at if scan else website.created_at,
    )


def _to_profile(website: Website, scan: Scan | None, policy_summary: str | None) -> WebsiteProfile:
    summary = _to_summary(website, scan)
    findings = scan.findings if scan else []

    breakdown = ScoreBreakdown(
        starting_score=100,
        deductions=[FindingRead.model_validate(f) for f in findings],
        final_score=summary.score,
        grade=summary.grade,
    )
    warnings = [
        Warning(
            id=f.rule_id,
            summary=f.explanation,
            detail=f.evidence,
            confidence=f.confidence,
            created_at=scan.scanned_at,
        )
        for f in findings
    ] if scan else []

    return WebsiteProfile(
        **summary.model_dump(),
        score_breakdown=breakdown,
        warnings=warnings,
        policy_url=scan.policy_url if scan else None,
        policy_summary=policy_summary,
    )


@router.get("/api/websites", response_model=list[WebsiteSummary])
def search_websites(q: str | None = Query(default=None), db: Session = Depends(get_db)) -> list[WebsiteSummary]:
    websites = list_websites(db, query=q)
    return [_to_summary(website, latest_scan(db, website.id)) for website in websites]


@router.get("/api/websites/{domain}", response_model=WebsiteProfile)
def get_website_profile(domain: str, db: Session = Depends(get_db)) -> WebsiteProfile:
    website = get_by_domain(db, domain)
    if not website:
        raise HTTPException(status_code=404, detail=f"No website found for domain {domain}")

    scan = latest_scan(db, website.id)
    policy = latest_policy_version(db, website.id)
    policy_summary = policy.structured_data.get("summary") if policy else None
    return _to_profile(website, scan, policy_summary)


@router.get("/api/websites/{domain}/scans")
def get_website_scans(domain: str, db: Session = Depends(get_db)) -> list[dict]:
    website = get_by_domain(db, domain)
    if not website:
        raise HTTPException(status_code=404, detail=f"No website found for domain {domain}")
    return [
        {"id": scan.id, "scanned_at": scan.scanned_at, "final_score": scan.final_score, "grade": scan.grade}
        for scan in score_history(db, website.id)
    ]


@router.get("/api/websites/{domain}/score-history", response_model=list[ScoreHistoryPoint])
def get_score_history(domain: str, db: Session = Depends(get_db)) -> list[ScoreHistoryPoint]:
    website = get_by_domain(db, domain)
    if not website:
        raise HTTPException(status_code=404, detail=f"No website found for domain {domain}")
    return [
        ScoreHistoryPoint(scanned_at=scan.scanned_at, score=scan.final_score)
        for scan in score_history(db, website.id)
    ]


@router.get("/api/websites/{domain}/policy-history", response_model=list[PolicyVersionRead])
def get_policy_history(domain: str, db: Session = Depends(get_db)) -> list[PolicyVersionRead]:
    website = get_by_domain(db, domain)
    if not website:
        raise HTTPException(status_code=404, detail=f"No website found for domain {domain}")
    return [PolicyVersionRead.model_validate(version) for version in policy_history(db, website.id)]
