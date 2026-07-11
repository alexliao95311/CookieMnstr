"""Seed demonstration websites for the public site.

Run: python -m app.seed.demo_data
"""

from datetime import datetime, timezone

from sqlalchemy import select

from app.database import SessionLocal
from app.models.finding import Finding
from app.models.policy_version import PolicyVersion
from app.models.scan import Scan
from app.models.website import Website
from app.repositories.scan_repository import latest_scan
from app.repositories.website_repository import get_by_domain, update_website_from_scan
from app.seed.constants import DEMO_DOMAINS
from app.seed.fixture_seed import seed_scan_from_fixture
from app.services.comparison_engine import apply_comparison_to_scan, behavior_from_scan, compare_policy_to_behavior
from app.services.scorer import grade_for_score
from tests.comparison_fixtures import questionable_advertising_analysis, transparent_advertising_analysis
from tests.test_openrouter import make_analysis_payload
from tests.test_scans import _valid_scan_payload


def _upsert_scan(db, domain: str, payload: dict, *, extra_raw: dict | None = None) -> Scan:
    website = get_by_domain(db, domain)
    if not website:
        raise RuntimeError(f"Expected website {domain} to exist")

    raw_summary = {
        "domain": domain,
        "scanned_at": payload["scanned_at"],
        "extension_version": payload.get("extension_version"),
        "data_origin": "seed",
        "cookie_summary": payload["cookie_summary"],
        "trackers": payload["trackers"],
        "consent_banner": payload["consent_banner"],
        "policy_best": payload.get("policy_best"),
        "score": payload["final_score"],
        "grade": payload["grade"],
    }
    if extra_raw:
        raw_summary.update(extra_raw)

    scan = Scan(
        website_id=website.id,
        source="seed",
        extension_version=payload.get("extension_version"),
        raw_summary=raw_summary,
        score=payload["final_score"],
        grade=payload["grade"],
        created_at=datetime.fromisoformat(payload["scanned_at"].replace("Z", "+00:00")),
    )
    scan.findings = [
        Finding(
            rule_id=item["rule_id"],
            category=item["category"],
            severity=item["severity"],
            title=item["title"],
            description=item["description"],
            evidence=item["evidence"] if isinstance(item["evidence"], dict) else {"summary": item["evidence"]},
            points_deducted=item["points_deducted"],
            confidence=item["confidence"],
        )
        for item in payload["deductions"]
    ]
    db.add(scan)
    db.flush()
    update_website_from_scan(website, scan.score, scan.grade, scan.created_at)
    return scan


def seed_demo_data() -> None:
    db = SessionLocal()
    try:
        existing = db.execute(select(Website).where(Website.domain == "transparent-demo.com")).scalar_one_or_none()
        if existing:
            print("Demo data already seeded; skipping.")
            return

        demo_sites = [
            ("transparent-demo.com", "Transparent Demo Shop", "ecommerce"),
            ("questionable-demo.com", "Questionable Demo Social", "social"),
            ("news-demo.com", "News Demo Daily", "news"),
            ("finance-demo.com", "Finance Demo Bank", "finance"),
            ("productivity-demo.com", "Productivity Demo App", "productivity"),
            ("clean-demo.com", "Clean Demo Site", "productivity"),
            ("analytics-demo.com", "Analytics Demo Site", "news"),
            ("banner-demo.com", "Banner Demo Site", "social"),
            ("mismatch-demo.com", "Mismatch Demo Site", "ecommerce"),
            ("social-demo.com", "Social Demo Network", "social"),
            ("ecommerce-demo.com", "Ecommerce Demo Store", "ecommerce"),
            ("minimal-demo.com", "Minimal Demo Site", "productivity"),
            ("tracker-heavy-demo.com", "Tracker Heavy Demo", "news"),
            ("consent-demo.com", "Consent Demo Site", "finance"),
            ("privacy-strong-demo.com", "Privacy Strong Demo", "finance"),
            ("retail-demo.com", "Retail Demo Shop", "ecommerce"),
            ("media-demo.com", "Media Demo Publisher", "news"),
            ("health-demo.com", "Health Demo Portal", "finance"),
        ]
        assert len(demo_sites) >= 15
        for domain, display_name, category in demo_sites:
            if domain not in DEMO_DOMAINS:
                raise RuntimeError(f"{domain} missing from DEMO_DOMAINS")
            db.add(Website(domain=domain, display_name=display_name, category=category))
        db.flush()

        seed_scan_from_fixture(
            db,
            domain="clean-demo.com",
            display_name="Clean Demo Site",
            category="productivity",
            fixture_name="clean-site",
        )
        seed_scan_from_fixture(
            db,
            domain="analytics-demo.com",
            display_name="Analytics Demo Site",
            category="news",
            fixture_name="analytics-heavy",
        )
        seed_scan_from_fixture(
            db,
            domain="banner-demo.com",
            display_name="Banner Demo Site",
            category="social",
            fixture_name="manipulative-banner",
        )
        seed_scan_from_fixture(
            db,
            domain="mismatch-demo.com",
            display_name="Mismatch Demo Site",
            category="ecommerce",
            fixture_name="policy-mismatch",
        )

        transparent_payload = _valid_scan_payload("transparent-demo.com")
        transparent_payload["consent_banner"] = {"detected": True, "signals": []}
        for score, day in [(88, 1), (91, 2), (85, 3)]:
            day_payload = dict(transparent_payload)
            day_payload["final_score"] = score
            day_payload["grade"] = grade_for_score(score)
            day_payload["scanned_at"] = f"2026-07-{day:02d}T12:00:00Z"
            transparent_scan = _upsert_scan(db, "transparent-demo.com", day_payload)

        transparent_baseline = make_analysis_payload()
        transparent_baseline["summary"] = "baseline policy without advertising sharing"
        transparent_updated = transparent_advertising_analysis().model_dump()
        transparent_updated["summary"] = "advertising sharing disclosed"
        db.add_all(
            [
                PolicyVersion(
                    website_id=transparent_scan.website_id,
                    policy_url="https://transparent-demo.com/privacy-v1",
                    content_hash="transparent-demo-hash-v1",
                    raw_text="Baseline privacy policy.",
                    structured_analysis=transparent_baseline,
                    created_at=datetime(2026, 7, 1, 12, 0, tzinfo=timezone.utc),
                ),
                PolicyVersion(
                    website_id=transparent_scan.website_id,
                    policy_url="https://transparent-demo.com/privacy",
                    content_hash="transparent-demo-hash-v2",
                    raw_text="We share data with advertising partners including Meta.",
                    structured_analysis=transparent_updated,
                    created_at=datetime(2026, 7, 2, 12, 0, tzinfo=timezone.utc),
                ),
            ]
        )

        questionable_payload = _valid_scan_payload("questionable-demo.com")
        questionable_payload["final_score"] = 79
        questionable_payload["grade"] = "C"
        questionable_payload["consent_banner"] = {
            "detected": True,
            "signals": [
                {
                    "id": "no_visible_reject",
                    "description": "An accept button was found without a visible reject button",
                    "severity": "high",
                }
            ],
        }
        questionable_scan = _upsert_scan(
            db,
            "questionable-demo.com",
            questionable_payload,
            extra_raw={"trackers_before_consent": True},
        )
        questionable_analysis = questionable_advertising_analysis().model_dump()
        questionable_analysis["summary"] = "advertising sharing not mentioned"
        db.add(
            PolicyVersion(
                website_id=questionable_scan.website_id,
                policy_url="https://questionable-demo.com/privacy",
                content_hash="questionable-demo-hash",
                raw_text="Generic privacy policy without advertising language.",
                structured_analysis=questionable_analysis,
            )
        )

        for domain, score in [
            ("news-demo.com", 84),
            ("finance-demo.com", 76),
            ("productivity-demo.com", 92),
            ("social-demo.com", 81),
            ("ecommerce-demo.com", 86),
            ("minimal-demo.com", 94),
            ("tracker-heavy-demo.com", 72),
            ("consent-demo.com", 78),
            ("privacy-strong-demo.com", 90),
            ("retail-demo.com", 83),
            ("media-demo.com", 80),
            ("health-demo.com", 77),
        ]:
            payload = _valid_scan_payload(domain)
            payload["trackers"] = [] if domain in {"minimal-demo.com", "privacy-strong-demo.com"} else payload["trackers"]
            if domain in {"minimal-demo.com", "privacy-strong-demo.com"}:
                payload["cookie_summary"]["by_category"]["advertising"] = 0
                payload["deductions"] = []
            payload["final_score"] = score
            payload["grade"] = grade_for_score(score)
            _upsert_scan(db, domain, payload)
            db.add(
                PolicyVersion(
                    website_id=get_by_domain(db, domain).id,
                    policy_url=f"https://{domain}/privacy",
                    content_hash=f"{domain}-hash",
                    raw_text=f"Privacy policy for {domain}.",
                    structured_analysis={"summary": "Demonstration policy record"},
                )
            )

        db.flush()
        questionable_website = get_by_domain(db, "questionable-demo.com")
        questionable_policy = db.execute(
            select(PolicyVersion).where(PolicyVersion.website_id == questionable_website.id)
        ).scalar_one()
        questionable_scan = latest_scan(db, questionable_website.id)
        analysis = questionable_advertising_analysis()
        warnings = compare_policy_to_behavior(behavior_from_scan(questionable_scan), analysis)
        apply_comparison_to_scan(questionable_scan, questionable_website, warnings)

        db.commit()
        print(f"Seeded {len(demo_sites)} demonstration websites.")
    finally:
        db.close()


if __name__ == "__main__":
    seed_demo_data()
