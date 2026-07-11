from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.policy_version import PolicyVersion
from app.repositories.policy_repository import latest_policy_version
from app.repositories.scan_repository import latest_scan
from app.repositories.website_repository import get_by_domain, get_or_create
from app.schemas.policy import PolicyAnalyzeRequest, PolicyAnalyzeResponse, StructuredPolicyClaims
from app.services.comparator import ObservedBehavior, compare_policy_to_behavior
from app.services.openrouter import OpenRouterError, extract_policy_claims
from app.services.policy_extractor import extract_readable_text, hash_content
from app.services.policy_fetcher import UnsafeUrlError, fetch_policy_html

router = APIRouter()


@router.post("/api/policies/analyze", response_model=PolicyAnalyzeResponse)
async def analyze_policy(body: PolicyAnalyzeRequest, db: Session = Depends(get_db)) -> PolicyAnalyzeResponse:
    try:
        html = await fetch_policy_html(body.url)
    except UnsafeUrlError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    text = extract_readable_text(html)
    content_hash = hash_content(text)

    try:
        claims = await extract_policy_claims(text)
    except OpenRouterError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    summary = (
        f"Advertising sharing: {claims.advertising_sharing}. "
        f"Analytics usage: {claims.analytics_usage}. "
        f"Third-party sharing: {claims.third_party_sharing}."
    )

    if body.domain:
        website = get_or_create(db, body.domain)
        existing = latest_policy_version(db, website.id)
        if not existing or existing.content_hash != content_hash:
            db.add(
                PolicyVersion(
                    website_id=website.id,
                    url=body.url,
                    content_hash=content_hash,
                    raw_text_excerpt=text[:2000],
                    structured_data={**claims.model_dump(), "summary": summary},
                )
            )
            db.commit()

    return PolicyAnalyzeResponse(url=body.url, content_hash=content_hash, claims=claims, summary=summary)


@router.post("/api/websites/{domain}/compare")
async def compare_website(domain: str, db: Session = Depends(get_db)) -> list[dict]:
    website = get_by_domain(db, domain)
    if not website:
        raise HTTPException(status_code=404, detail=f"No website found for domain {domain}")

    scan = latest_scan(db, website.id)
    policy = latest_policy_version(db, website.id)
    if not scan or not policy or not policy.structured_data:
        raise HTTPException(
            status_code=409,
            detail="A scan and an analyzed policy are both required before comparing behavior to policy",
        )

    claims = StructuredPolicyClaims.model_validate(policy.structured_data)
    trackers = scan.trackers or []
    behavior = ObservedBehavior(
        has_advertising_tracker=any(t.get("category") == "advertising" for t in trackers),
        has_analytics_tracker=any(t.get("category") == "analytics" for t in trackers),
        has_session_recording_tracker=any(t.get("category") == "session_recording" for t in trackers),
        third_party_cookie_count=scan.cookie_summary.get("third_party_count", 0),
        long_lived_cookie_count=scan.cookie_summary.get("persistent_over_one_year_count", 0),
    )

    gaps = compare_policy_to_behavior(behavior, claims)
    return [
        {"rule_id": gap.rule_id, "summary": gap.summary, "detail": gap.detail, "confidence": gap.confidence}
        for gap in gaps
    ]
