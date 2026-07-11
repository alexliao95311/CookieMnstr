import pytest

from app.seed.constants import AUTOMATED_SCAN_ALLOWLIST
from app.services.automated_scan_ingest import persist_automated_scan
from app.services.automated_scanner import DomainNotAllowedError, run_automated_scan
from app.services.scorer import compute_score
from tests.support.fixture_server import serve_fixture_site

pytestmark = pytest.mark.asyncio


async def _require_chromium() -> None:
    try:
        from playwright.async_api import async_playwright

        async with async_playwright() as playwright:
            browser = await playwright.chromium.launch(headless=True)
            await browser.close()
    except Exception as exc:  # pragma: no cover - environment dependent
        pytest.skip(f"Playwright Chromium is not available: {exc}")


@pytest.mark.parametrize(
    ("fixture_name", "domain", "expected_rule"),
    [
        ("clean-site", "clean-demo.com", None),
        ("analytics-heavy", "analytics-demo.com", "TRACKER_ADVERTISING"),
        ("manipulative-banner", "banner-demo.com", "CONSENT_BANNER_NO_VISIBLE_REJECT"),
        ("policy-mismatch", "mismatch-demo.com", "TRACKER_ADVERTISING"),
    ],
)
async def test_fixture_scans_produce_expected_findings(fixture_name, domain, expected_rule, db_session):
    await _require_chromium()
    with serve_fixture_site(fixture_name) as target_url:
        result = await run_automated_scan(domain, allowlist=AUTOMATED_SCAN_ALLOWLIST, target_url=target_url)

    artifacts = result.artifacts
    score, grade, findings = compute_score(
        artifacts.trackers,
        artifacts.cookie_summary,
        artifacts.consent_banner,
        artifacts.policy_best,
    )
    rule_ids = {finding.rule_id for finding in findings}
    if expected_rule is None:
        assert artifacts.policy_best is not None
        assert score >= 70
    else:
        assert expected_rule in rule_ids

    scan = persist_automated_scan(db_session, result)
    assert scan.source == "automated"
    assert scan.score == score
    assert scan.grade == grade


async def test_rejects_non_allowlisted_domain():
    await _require_chromium()
    with pytest.raises(DomainNotAllowedError):
        await run_automated_scan("google.com", allowlist=AUTOMATED_SCAN_ALLOWLIST)
