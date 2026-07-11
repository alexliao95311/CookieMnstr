from __future__ import annotations

from datetime import datetime, timezone
from pathlib import Path

from app.models.finding import Finding
from app.models.scan import Scan
from app.repositories.website_repository import get_by_domain, update_website_from_scan
from app.services.browser_detection import analyze_page_content
from app.services.scorer import compute_score

FIXTURE_ROOT = Path(__file__).resolve().parents[2] / "tests" / "fixtures" / "sites"


def seed_scan_from_fixture(
    db,
    *,
    domain: str,
    display_name: str,
    category: str,
    fixture_name: str,
    scanned_at: datetime | None = None,
) -> Scan:
    website = get_by_domain(db, domain)
    if website is None:
        raise RuntimeError(f"Expected website {domain} to exist")
    website.display_name = display_name
    website.category = category

    html = (FIXTURE_ROOT / fixture_name / "index.html").read_text(encoding="utf-8")
    page_url = f"https://{domain}/"
    artifacts = analyze_page_content(html=html, page_url=page_url, cookies=[])
    final_score, grade, findings = compute_score(
        artifacts.trackers,
        artifacts.cookie_summary,
        artifacts.consent_banner,
        artifacts.policy_best,
    )
    created_at = scanned_at or datetime.now(timezone.utc)
    raw_summary = {
        "domain": domain,
        "scanned_at": created_at.isoformat(),
        "data_origin": "seed",
        "seed_fixture": fixture_name,
        "cookie_summary": artifacts.cookie_summary.model_dump(),
        "trackers": [tracker.model_dump() for tracker in artifacts.trackers],
        "consent_banner": artifacts.consent_banner.model_dump(),
        "policy_best": artifacts.policy_best.model_dump() if artifacts.policy_best else None,
        "score": final_score,
        "grade": grade,
    }
    scan = Scan(
        website_id=website.id,
        source="seed",
        extension_version=None,
        raw_summary=raw_summary,
        score=final_score,
        grade=grade,
        created_at=created_at,
    )
    scan.findings = [
        Finding(
            rule_id=item.rule_id,
            category=item.category,
            severity=item.severity,
            title=item.title,
            description=item.description,
            evidence=item.evidence if isinstance(item.evidence, dict) else {"summary": item.evidence},
            points_deducted=item.points_deducted,
            confidence=item.confidence,
        )
        for item in findings
    ]
    db.add(scan)
    db.flush()
    update_website_from_scan(website, final_score, grade, created_at)
    return scan
