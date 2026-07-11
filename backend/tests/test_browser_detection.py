from pathlib import Path

import pytest

from app.services.browser_detection import analyze_page_content
from app.services.scorer import compute_score

FIXTURE_ROOT = Path(__file__).resolve().parent / "fixtures" / "sites"


def _load_fixture(name: str) -> str:
    return (FIXTURE_ROOT / name / "index.html").read_text(encoding="utf-8")


def test_clean_site_has_policy_link_and_few_findings():
    artifacts = analyze_page_content(
        html=_load_fixture("clean-site"),
        page_url="http://127.0.0.1/clean-site/",
        cookies=[],
    )
    assert artifacts.policy_best is not None
    assert "privacy" in artifacts.policy_best.url
    score, grade, findings = compute_score(
        artifacts.trackers,
        artifacts.cookie_summary,
        artifacts.consent_banner,
        artifacts.policy_best,
    )
    assert score >= 85
    assert not any(finding.rule_id.startswith("TRACKER_") for finding in findings)


def test_analytics_heavy_site_detects_trackers_and_cookies():
    artifacts = analyze_page_content(
        html=_load_fixture("analytics-heavy"),
        page_url="http://127.0.0.1/analytics-heavy/",
        cookies=[],
    )
    tracker_ids = {tracker.id for tracker in artifacts.trackers}
    assert "google-analytics" in tracker_ids
    assert "meta-pixel" in tracker_ids
    score, _, findings = compute_score(
        artifacts.trackers,
        artifacts.cookie_summary,
        artifacts.consent_banner,
        artifacts.policy_best,
    )
    assert score < 90
    assert any(finding.rule_id == "TRACKER_ADVERTISING" for finding in findings)


def test_manipulative_banner_site_flags_consent_issues():
    artifacts = analyze_page_content(
        html=_load_fixture("manipulative-banner"),
        page_url="http://127.0.0.1/manipulative-banner/",
        cookies=[],
    )
    assert artifacts.consent_banner.detected is True
    signal_ids = {signal.id for signal in artifacts.consent_banner.signals}
    assert "no_visible_reject" in signal_ids
    assert "preselected_nonessential" in signal_ids
    assert "blocks_page_access" in signal_ids


def test_policy_mismatch_site_has_advertising_trackers():
    artifacts = analyze_page_content(
        html=_load_fixture("policy-mismatch"),
        page_url="http://127.0.0.1/policy-mismatch/",
        cookies=[],
    )
    assert any(tracker.category == "advertising" for tracker in artifacts.trackers)
    assert artifacts.policy_best is not None
