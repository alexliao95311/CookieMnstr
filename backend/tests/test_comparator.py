from app.schemas.policy import StructuredPolicyClaims
from app.services.comparator import ObservedBehavior, compare_policy_to_behavior


def test_flags_advertising_gap_when_not_disclosed():
    behavior = ObservedBehavior(
        has_advertising_tracker=True,
        has_analytics_tracker=True,
        has_session_recording_tracker=True,
        third_party_cookie_count=4,
        long_lived_cookie_count=2,
    )
    claims = StructuredPolicyClaims(
        advertising_sharing="not_mentioned",
        analytics_usage="disclosed",
        browsing_activity="disclosed",
        retention_period="disclosed",
        third_party_sharing="disclosed",
    )

    gaps = compare_policy_to_behavior(behavior, claims)

    rule_ids = {gap.rule_id for gap in gaps}
    assert "GAP_ADVERTISING_NOT_MENTIONED" in rule_ids
    assert "GAP_ANALYTICS_NOT_MENTIONED" not in rule_ids


def test_no_gaps_when_everything_is_disclosed():
    behavior = ObservedBehavior(
        has_advertising_tracker=True,
        has_analytics_tracker=True,
        has_session_recording_tracker=False,
        third_party_cookie_count=1,
        long_lived_cookie_count=1,
    )
    claims = StructuredPolicyClaims(
        advertising_sharing="disclosed",
        analytics_usage="disclosed",
        browsing_activity="disclosed",
        retention_period="disclosed",
        third_party_sharing="disclosed",
    )

    assert compare_policy_to_behavior(behavior, claims) == []


def test_no_gaps_when_no_trackers_detected():
    behavior = ObservedBehavior(
        has_advertising_tracker=False,
        has_analytics_tracker=False,
        has_session_recording_tracker=False,
        third_party_cookie_count=0,
        long_lived_cookie_count=0,
    )
    claims = StructuredPolicyClaims(
        advertising_sharing="not_mentioned",
        analytics_usage="not_mentioned",
        browsing_activity="not_mentioned",
        retention_period="not_mentioned",
        third_party_sharing="not_mentioned",
    )

    assert compare_policy_to_behavior(behavior, claims) == []
