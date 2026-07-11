from app.schemas.structured_policy import StructuredPolicyAnalysis
from app.services.comparison_engine import ObservedBehavior
from tests.test_openrouter import _claim, make_analysis_payload


def transparent_advertising_analysis() -> StructuredPolicyAnalysis:
    return StructuredPolicyAnalysis.model_validate(
        make_analysis_payload(
            data_sharing={
                "advertisers": _claim(
                    "true",
                    "We share data with advertising partners including Meta.",
                    "high",
                ),
            },
            data_usage={
                "advertising": _claim(
                    "true",
                    "We use advertising technologies such as the Meta Pixel.",
                    "high",
                ),
            },
        )
    )


def questionable_advertising_analysis() -> StructuredPolicyAnalysis:
    return StructuredPolicyAnalysis.model_validate(make_analysis_payload())


def disclosed_session_recording_analysis() -> StructuredPolicyAnalysis:
    return StructuredPolicyAnalysis.model_validate(
        make_analysis_payload(
            data_collected={
                "browsing_activity": _claim(
                    "true",
                    "We collect browsing and interaction data through session replay tools.",
                    "high",
                ),
            }
        )
    )


def disclosed_persistent_tracking_analysis() -> StructuredPolicyAnalysis:
    return StructuredPolicyAnalysis.model_validate(
        make_analysis_payload(
            other={
                "retention_period_clarity": _claim(
                    "true",
                    "Advertising cookies are retained for up to 13 months.",
                    "high",
                ),
            },
            data_collected={
                "device_identifiers": _claim(
                    "true",
                    "We collect device identifiers for analytics and advertising.",
                    "high",
                ),
            },
        )
    )


def disclosed_precise_location_analysis() -> StructuredPolicyAnalysis:
    return StructuredPolicyAnalysis.model_validate(
        make_analysis_payload(
            data_collected={
                "precise_location": _claim(
                    "true",
                    "We collect precise location when you grant location permission.",
                    "high",
                ),
            }
        )
    )


def ai_training_analysis() -> StructuredPolicyAnalysis:
    return StructuredPolicyAnalysis.model_validate(
        make_analysis_payload(
            data_usage={
                "ai_or_model_training": _claim(
                    "true",
                    "We may use data to train machine learning models.",
                    "high",
                ),
            }
        )
    )


def data_sale_analysis() -> StructuredPolicyAnalysis:
    return StructuredPolicyAnalysis.model_validate(
        make_analysis_payload(
            data_sharing={
                "sale_of_data": _claim("true", "We may sell personal information.", "high"),
            }
        )
    )


def unclear_retention_analysis() -> StructuredPolicyAnalysis:
    return StructuredPolicyAnalysis.model_validate(
        make_analysis_payload(
            other={
                "retention_period_clarity": _claim(
                    "unclear",
                    "Retention periods may vary depending on the type of data.",
                    "medium",
                ),
            }
        )
    )


def no_deletion_analysis() -> StructuredPolicyAnalysis:
    return StructuredPolicyAnalysis.model_validate(make_analysis_payload())


def meta_pixel_behavior() -> ObservedBehavior:
    return ObservedBehavior(
        advertising_trackers=["Meta Pixel"],
        session_recording_trackers=[],
        analytics_trackers=[],
        third_party_cookie_count=1,
        long_lived_cookie_count=0,
        precise_location_observed=False,
        consent_banner_detected=True,
        consent_banner_signals=[],
        trackers_before_consent=False,
    )


def empty_behavior() -> ObservedBehavior:
    return ObservedBehavior(
        advertising_trackers=[],
        session_recording_trackers=[],
        analytics_trackers=[],
        third_party_cookie_count=0,
        long_lived_cookie_count=0,
        precise_location_observed=False,
        consent_banner_detected=False,
        consent_banner_signals=[],
        trackers_before_consent=False,
    )
