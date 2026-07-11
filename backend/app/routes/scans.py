from datetime import datetime
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.finding import Finding
from app.models.scan import Scan
from app.repositories.website_repository import get_or_create, update_website_from_scan
from app.schemas.scan import ScanRead
from app.services.scan_ingest import build_raw_summary, normalize_scan_payload
from app.utils.domain import InvalidDomainError, validate_domain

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

    try:
        scan_in = normalize_scan_payload(raw_body)
    except (ValueError, InvalidDomainError) as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    website = get_or_create(db, scan_in.domain)
    raw_summary = build_raw_summary(scan_in)

    scan = Scan(
        website_id=website.id,
        source="extension",
        extension_version=scan_in.extension_version,
        raw_summary=raw_summary,
        score=scan_in.final_score,
        grade=scan_in.grade,
        created_at=scan_in.scanned_at,
    )
    scan.findings = [
        Finding(
            rule_id=deduction.rule_id,
            category=deduction.category,
            severity=deduction.severity,
            title=deduction.title,
            description=deduction.description,
            evidence=deduction.evidence if isinstance(deduction.evidence, dict) else {"summary": deduction.evidence},
            points_deducted=deduction.points_deducted,
            confidence=deduction.confidence,
        )
        for deduction in scan_in.deductions
    ]

    update_website_from_scan(website, scan_in.final_score, scan_in.grade, scan_in.scanned_at)

    db.add(scan)
    db.commit()
    db.refresh(scan)
    return scan
