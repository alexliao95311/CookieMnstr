from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.finding import Finding
from app.models.scan import Scan
from app.repositories.website_repository import get_or_create
from app.schemas.scan import ScanCreate, ScanRead

router = APIRouter()

FORBIDDEN_FIELDS = {"value", "cookie_value", "token", "authorization", "password"}


def _contains_forbidden_field(payload: Any) -> bool:
    if isinstance(payload, dict):
        return any(
            key.lower() in FORBIDDEN_FIELDS or _contains_forbidden_field(value)
            for key, value in payload.items()
        )
    if isinstance(payload, list):
        return any(_contains_forbidden_field(item) for item in payload)
    return False


@router.post("/api/scans", response_model=ScanRead, status_code=201)
async def submit_scan(request: Request, db: Session = Depends(get_db)) -> Scan:
    raw_body = await request.json()
    if _contains_forbidden_field(raw_body):
        raise HTTPException(
            status_code=422,
            detail="Scan payload contains a forbidden field (cookie values, tokens, or credentials are never accepted)",
        )

    scan_in = ScanCreate.model_validate(raw_body)
    website = get_or_create(db, scan_in.domain)

    scan = Scan(
        website_id=website.id,
        source="extension",
        scanned_at=scan_in.scanned_at,
        cookie_summary=scan_in.cookie_summary.model_dump(),
        trackers=[t.model_dump() for t in scan_in.trackers],
        consent_banner=scan_in.consent_banner.model_dump(),
        policy_url=scan_in.policy_best.url if scan_in.policy_best else None,
        final_score=scan_in.final_score,
        grade=scan_in.grade,
    )
    scan.findings = [
        Finding(
            rule_id=d.rule_id,
            points=d.points,
            explanation=d.explanation,
            evidence=d.evidence,
            confidence=d.confidence,
        )
        for d in scan_in.deductions
    ]

    db.add(scan)
    db.commit()
    db.refresh(scan)
    return scan
