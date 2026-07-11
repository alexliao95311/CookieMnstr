import pytest

from app.models.policy_version import PolicyVersion
from app.models.website import Website
from app.schemas.structured_policy import StructuredPolicyAnalysis
from app.services.comparison_engine import ObservedBehavior, compare_policy_to_behavior
from tests.comparison_fixtures import (
    ai_training_analysis,
    data_sale_analysis,
    disclosed_persistent_tracking_analysis,
    disclosed_precise_location_analysis,
    disclosed_session_recording_analysis,
    empty_behavior,
    meta_pixel_behavior,
    no_deletion_analysis,
    questionable_advertising_analysis,
    transparent_advertising_analysis,
    unclear_retention_analysis,
)
from tests.test_openrouter import _claim, make_analysis_payload
from tests.test_scans import _valid_scan_payload


def _rule_ids(warnings) -> set[str]:
    return {warning.rule_id for warning in warnings}


def test_advertising_gap_when_policy_does_not_mention_advertising():
    warnings = compare_policy_to_behavior(meta_pixel_behavior(), questionable_advertising_analysis())
    assert "POLICY_GAP_ADVERTISING_NOT_MENTIONED" in _rule_ids(warnings)
    warning = next(w for w in warnings if w.rule_id == "POLICY_GAP_ADVERTISING_NOT_MENTIONED")
    assert "Meta Pixel" in warning.observed_evidence
    assert "Possible disclosure gap" in warning.title
    assert warning.score_impact > 0


def test_no_advertising_gap_when_policy_clearly_discloses_advertising():
    warnings = compare_policy_to_behavior(meta_pixel_behavior(), transparent_advertising_analysis())
    assert "POLICY_GAP_ADVERTISING_NOT_MENTIONED" not in _rule_ids(warnings)


def test_session_recording_gap_when_browsing_not_disclosed():
    behavior = ObservedBehavior(
        advertising_trackers=[],
        session_recording_trackers=["Hotjar"],
        analytics_trackers=[],
        third_party_cookie_count=0,
        long_lived_cookie_count=0,
        precise_location_observed=False,
        consent_banner_detected=True,
        consent_banner_signals=[],
        trackers_before_consent=False,
    )
    warnings = compare_policy_to_behavior(behavior, questionable_advertising_analysis())
    assert "POLICY_GAP_SESSION_RECORDING_NOT_DISCLOSED" in _rule_ids(warnings)


def test_no_session_recording_gap_when_browsing_disclosed():
    behavior = ObservedBehavior(
        advertising_trackers=[],
        session_recording_trackers=["Hotjar"],
        analytics_trackers=[],
        third_party_cookie_count=0,
        long_lived_cookie_count=0,
        precise_location_observed=False,
        consent_banner_detected=True,
        consent_banner_signals=[],
        trackers_before_consent=False,
    )
    warnings = compare_policy_to_behavior(behavior, disclosed_session_recording_analysis())
    assert "POLICY_GAP_SESSION_RECORDING_NOT_DISCLOSED" not in _rule_ids(warnings)


def test_persistent_tracking_gap_when_not_discussed():
    behavior = ObservedBehavior(
        advertising_trackers=[],
        session_recording_trackers=[],
        analytics_trackers=[],
        third_party_cookie_count=3,
        long_lived_cookie_count=2,
        precise_location_observed=False,
        consent_banner_detected=True,
        consent_banner_signals=[],
        trackers_before_consent=False,
    )
    warnings = compare_policy_to_behavior(behavior, questionable_advertising_analysis())
    assert "POLICY_GAP_PERSISTENT_TRACKING_NOT_DISCUSSED" in _rule_ids(warnings)


def test_no_persistent_tracking_gap_when_policy_discusses_retention():
    behavior = ObservedBehavior(
        advertising_trackers=[],
        session_recording_trackers=[],
        analytics_trackers=[],
        third_party_cookie_count=3,
        long_lived_cookie_count=2,
        precise_location_observed=False,
        consent_banner_detected=True,
        consent_banner_signals=[],
        trackers_before_consent=False,
    )
    warnings = compare_policy_to_behavior(behavior, disclosed_persistent_tracking_analysis())
    assert "POLICY_GAP_PERSISTENT_TRACKING_NOT_DISCUSSED" not in _rule_ids(warnings)


def test_precise_location_gap_when_not_mentioned():
    behavior = ObservedBehavior(
        advertising_trackers=[],
        session_recording_trackers=[],
        analytics_trackers=[],
        third_party_cookie_count=0,
        long_lived_cookie_count=0,
        precise_location_observed=True,
        consent_banner_detected=True,
        consent_banner_signals=[],
        trackers_before_consent=False,
    )
    warnings = compare_policy_to_behavior(behavior, questionable_advertising_analysis())
    assert "POLICY_GAP_PRECISE_LOCATION_NOT_MENTIONED" in _rule_ids(warnings)


def test_no_precise_location_gap_when_disclosed():
    behavior = ObservedBehavior(
        advertising_trackers=[],
        session_recording_trackers=[],
        analytics_trackers=[],
        third_party_cookie_count=0,
        long_lived_cookie_count=0,
        precise_location_observed=True,
        consent_banner_detected=True,
        consent_banner_signals=[],
        trackers_before_consent=False,
    )
    warnings = compare_policy_to_behavior(behavior, disclosed_precise_location_analysis())
    assert "POLICY_GAP_PRECISE_LOCATION_NOT_MENTIONED" not in _rule_ids(warnings)


def test_ai_training_notice_when_policy_mentions_training():
    warnings = compare_policy_to_behavior(empty_behavior(), ai_training_analysis())
    assert "POLICY_NOTICE_AI_TRAINING_DISCLOSED" in _rule_ids(warnings)


def test_data_sale_notice_when_policy_allows_sale():
    warnings = compare_policy_to_behavior(empty_behavior(), data_sale_analysis())
    assert "POLICY_NOTICE_DATA_SALE_OR_AD_SHARING" in _rule_ids(warnings)


def test_retention_unclear_warning():
    behavior = ObservedBehavior(
        advertising_trackers=[],
        session_recording_trackers=[],
        analytics_trackers=[],
        third_party_cookie_count=0,
        long_lived_cookie_count=2,
        precise_location_observed=False,
        consent_banner_detected=True,
        consent_banner_signals=[],
        trackers_before_consent=False,
    )
    warnings = compare_policy_to_behavior(behavior, unclear_retention_analysis())
    warning = next(w for w in warnings if w.rule_id == "POLICY_GAP_RETENTION_UNCLEAR")
    assert warning.policy_evidence.startswith("Retention periods may vary")


def test_no_deletion_right_warning():
    warnings = compare_policy_to_behavior(empty_behavior(), no_deletion_analysis())
    assert "POLICY_GAP_NO_DELETION_RIGHT" in _rule_ids(warnings)


def test_no_deletion_warning_suppressed_when_deletion_disclosed():
    analysis = StructuredPolicyAnalysis.model_validate(
        make_analysis_payload(
            user_rights={
                "deletion": _claim("true", "You may request deletion of your personal data.", "high"),
            }
        )
    )
    warnings = compare_policy_to_behavior(empty_behavior(), analysis)
    assert "POLICY_GAP_NO_DELETION_RIGHT" not in _rule_ids(warnings)


def test_consent_no_visible_reject_warning():
    behavior = ObservedBehavior(
        advertising_trackers=[],
        session_recording_trackers=[],
        analytics_trackers=[],
        third_party_cookie_count=0,
        long_lived_cookie_count=0,
        precise_location_observed=False,
        consent_banner_detected=True,
        consent_banner_signals=[
            {
                "id": "no_visible_reject",
                "description": "An accept button was found without a visible reject button",
                "severity": "high",
            }
        ],
        trackers_before_consent=False,
    )
    warnings = compare_policy_to_behavior(behavior, questionable_advertising_analysis())
    assert "CONSENT_GAP_NO_VISIBLE_REJECT" in _rule_ids(warnings)


def test_trackers_before_consent_warning():
    behavior = ObservedBehavior(
        advertising_trackers=["Meta Pixel"],
        session_recording_trackers=[],
        analytics_trackers=[],
        third_party_cookie_count=2,
        long_lived_cookie_count=0,
        precise_location_observed=False,
        consent_banner_detected=False,
        consent_banner_signals=[],
        trackers_before_consent=True,
    )
    warnings = compare_policy_to_behavior(behavior, questionable_advertising_analysis())
    assert "CONSENT_GAP_TRACKERS_BEFORE_CONSENT" in _rule_ids(warnings)


def test_warnings_use_neutral_language_only():
    warnings = compare_policy_to_behavior(meta_pixel_behavior(), questionable_advertising_analysis())
    forbidden = ("illegal", "fraud", "gdpr violation", "company is lying")
    blob = " ".join(
        f"{warning.title} {warning.explanation}".lower() for warning in warnings
    )
    for phrase in forbidden:
        assert phrase not in blob


def test_transparent_site_meta_pixel_with_disclosed_policy(client, db_session):
    payload = _valid_scan_payload("transparent-example.com")
    client.post("/api/scans", json=payload)

    website = db_session.query(Website).filter_by(domain="transparent-example.com").one()
    analysis = transparent_advertising_analysis().model_dump()
    analysis["summary"] = "advertising sharing disclosed"
    db_session.add(
        PolicyVersion(
            website_id=website.id,
            policy_url="https://transparent-example.com/privacy",
            content_hash="transparent-hash",
            raw_text="We share data with advertising partners including Meta.",
            structured_analysis=analysis,
        )
    )
    db_session.commit()

    response = client.post("/api/websites/transparent-example.com/compare")
    assert response.status_code == 200
    body = response.json()
    rule_ids = {warning["ruleId"] for warning in body["warnings"]}
    assert "POLICY_GAP_ADVERTISING_NOT_MENTIONED" not in rule_ids


def test_questionable_site_meta_pixel_without_advertising_disclosure(client, db_session):
    payload = _valid_scan_payload("questionable-example.com")
    client.post("/api/scans", json=payload)

    website = db_session.query(Website).filter_by(domain="questionable-example.com").one()
    analysis = questionable_advertising_analysis().model_dump()
    analysis["summary"] = "advertising sharing not mentioned"
    db_session.add(
        PolicyVersion(
            website_id=website.id,
            policy_url="https://questionable-example.com/privacy",
            content_hash="questionable-hash",
            raw_text="Generic privacy policy without advertising language.",
            structured_analysis=analysis,
        )
    )
    db_session.commit()

    response = client.post("/api/websites/questionable-example.com/compare")
    assert response.status_code == 200
    body = response.json()
    warning = next(
        item for item in body["warnings"] if item["ruleId"] == "POLICY_GAP_ADVERTISING_NOT_MENTIONED"
    )
    assert "Meta Pixel" in warning["observedEvidence"]
    assert body["score"] < 91
    assert body["findingsSaved"] >= 1

    profile = client.get("/api/websites/questionable-example.com").json()
    assert any(
        item["ruleId"] == "POLICY_GAP_ADVERTISING_NOT_MENTIONED"
        for item in profile["behaviorPolicyFindings"]
    )
