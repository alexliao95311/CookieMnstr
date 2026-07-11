"""Persist automated Playwright scans using server-side scoring."""

from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.models.finding import Finding
from app.models.scan import Scan
from app.repositories.website_repository import get_or_create, update_website_from_scan
from app.schemas.scan import ScanRead
from app.services.automated_scanner import AutomatedScanResult
from app.services.scorer import compute_score
from app.utils.domain import validate_domain

SCANNER_VERSION = "1.0.0"


def build_raw_summary(result: AutomatedScanResult, *, final_score: int, grade: str) -> dict:
    artifacts = result.artifacts
    return {
        "domain": result.domain,
        "scanned_at": result.scanned_at.isoformat(),
        "scanner_version": SCANNER_VERSION,
        "scan_configuration": result.configuration.as_dict(),
        "scan_protections": result.protections,
        "page_url": result.page_url,
        "cookie_summary": artifacts.cookie_summary.model_dump(),
        "trackers": [tracker.model_dump() for tracker in artifacts.trackers],
        "consent_banner": artifacts.consent_banner.model_dump(),
        "policy_best": artifacts.policy_best.model_dump() if artifacts.policy_best else None,
        "script_srcs": artifacts.script_srcs,
        "iframe_srcs": artifacts.iframe_srcs,
        "cookie_names": artifacts.cookie_names,
        "score": final_score,
        "grade": grade,
        "data_origin": "automated",
    }


def persist_automated_scan(db: Session, result: AutomatedScanResult) -> Scan:
    normalized_domain = validate_domain(result.domain)
    website = get_or_create(db, normalized_domain)
    artifacts = result.artifacts
    final_score, grade, findings = compute_score(
        artifacts.trackers,
        artifacts.cookie_summary,
        artifacts.consent_banner,
        artifacts.policy_best,
    )
    scan = Scan(
        website_id=website.id,
        source="automated",
        extension_version=None,
        raw_summary=build_raw_summary(result, final_score=final_score, grade=grade),
        score=final_score,
        grade=grade,
        created_at=result.scanned_at or datetime.now(timezone.utc),
    )
    scan.findings = [
        Finding(
            rule_id=finding.rule_id,
            category=finding.category,
            severity=finding.severity,
            title=finding.title,
            description=finding.description,
            evidence=finding.evidence if isinstance(finding.evidence, dict) else {"summary": finding.evidence},
            points_deducted=finding.points_deducted,
            confidence=finding.confidence,
        )
        for finding in findings
    ]
    update_website_from_scan(website, final_score, grade, scan.created_at)
    db.add(scan)
    db.commit()
    db.refresh(scan)
    return scan


def scan_to_read(scan: Scan) -> ScanRead:
    return ScanRead.model_validate(scan)
