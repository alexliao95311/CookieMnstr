import json
from unittest.mock import AsyncMock, MagicMock, patch

import httpx
import pytest
from pydantic import ValidationError

from app.schemas.structured_policy import StructuredPolicyAnalysis
from app.services.openrouter import (
    OpenRouterError,
    clear_analysis_cache,
    extract_structured_policy_analysis,
    get_cached_analysis,
)

ADVERTISING_POLICY_TEXT = """
We collect browsing activity and device identifiers. We share data with advertisers
and use cookies for targeted advertising. You may opt out of sale or sharing.
"""

UNCLEAR_RETENTION_POLICY_TEXT = """
We retain personal information for as long as necessary to provide our services.
Retention periods may vary depending on the type of data and legal requirements.
"""


def _claim(
    value: str = "not_mentioned",
    evidence: str = "",
    confidence: str = "low",
) -> dict[str, str]:
    return {"value": value, "evidence": evidence, "confidence": confidence}


def _section(fields: list[str], **overrides: dict[str, str]) -> dict[str, dict[str, str]]:
    return {name: overrides.get(name, _claim()) for name in fields}


def make_analysis_payload(**overrides: dict) -> dict:
    payload = {
        "data_collected": _section(
            [
                "account_information",
                "payment_information",
                "precise_location",
                "approximate_location",
                "contacts",
                "browsing_activity",
                "device_identifiers",
                "biometric_information",
                "user_content",
            ],
            **overrides.get("data_collected", {}),
        ),
        "data_usage": _section(
            [
                "service_operation",
                "personalization",
                "analytics",
                "advertising",
                "fraud_prevention",
                "ai_or_model_training",
            ],
            **overrides.get("data_usage", {}),
        ),
        "data_sharing": _section(
            [
                "service_providers",
                "advertisers",
                "affiliates",
                "government_or_legal_requests",
                "sale_of_data",
            ],
            **overrides.get("data_sharing", {}),
        ),
        "user_rights": _section(
            ["access", "correction", "deletion", "portability", "opt_out_of_sale_or_sharing"],
            **overrides.get("user_rights", {}),
        ),
        "other": _section(
            ["retention_period_clarity", "children_or_minors", "international_transfers", "policy_change_notice"],
            **overrides.get("other", {}),
        ),
    }
    for key, value in overrides.items():
        if key not in {"data_collected", "data_usage", "data_sharing", "user_rights", "other"}:
            payload[key] = value
    return payload


def advertising_analysis_payload() -> dict:
    return make_analysis_payload(
        data_collected={
            "browsing_activity": _claim(
                "true",
                "We collect browsing activity",
                "high",
            ),
            "device_identifiers": _claim(
                "true",
                "device identifiers",
                "high",
            ),
        },
        data_usage={
            "advertising": _claim(
                "true",
                "use cookies for targeted advertising",
                "high",
            ),
        },
        data_sharing={
            "advertisers": _claim(
                "true",
                "share data with advertisers",
                "high",
            ),
        },
        user_rights={
            "opt_out_of_sale_or_sharing": _claim(
                "true",
                "You may opt out of sale or sharing",
                "high",
            ),
        },
    )


def unclear_retention_analysis_payload() -> dict:
    return make_analysis_payload(
        other={
            "retention_period_clarity": _claim(
                "unclear",
                "Retention periods may vary depending on the type of data",
                "medium",
            ),
        },
    )


def openrouter_response(content: dict, *, prompt_tokens: int = 1200, completion_tokens: int = 400) -> dict:
    return {
        "model": "openai/gpt-4o-mini",
        "choices": [{"message": {"content": json.dumps(content)}}],
        "usage": {"prompt_tokens": prompt_tokens, "completion_tokens": completion_tokens},
        "cost": 0.0024,
    }


@pytest.fixture(autouse=True)
def reset_cache():
    clear_analysis_cache()
    yield
    clear_analysis_cache()


@pytest.fixture()
def mock_settings(monkeypatch):
    settings = MagicMock()
    settings.openrouter_api_key = "test-key"
    settings.openrouter_model = "openai/gpt-4o-mini"
    monkeypatch.setattr("app.services.openrouter.get_settings", lambda: settings)
    return settings


@pytest.mark.asyncio
async def test_extract_policy_claims_requires_api_key(monkeypatch):
    settings = MagicMock()
    settings.openrouter_api_key = ""
    monkeypatch.setattr("app.services.openrouter.get_settings", lambda: settings)

    with pytest.raises(OpenRouterError, match="OPENROUTER_API_KEY"):
        await extract_structured_policy_analysis("Some policy text")


@pytest.mark.asyncio
async def test_valid_structured_output(mock_settings):
    payload = advertising_analysis_payload()
    mock_post = AsyncMock(return_value=MagicMock(status_code=200, raise_for_status=MagicMock()))
    mock_post.return_value.json.return_value = openrouter_response(payload)

    with patch("app.services.openrouter.httpx.AsyncClient") as client_cls:
        client_cls.return_value.__aenter__.return_value.post = mock_post
        analysis = await extract_structured_policy_analysis(ADVERTISING_POLICY_TEXT)

    assert analysis.data_sharing.advertisers.value == "true"
    assert "advertisers" in analysis.data_sharing.advertisers.evidence
    assert analysis.data_usage.advertising.value == "true"
    mock_post.assert_called_once()
    request_json = mock_post.call_args.kwargs["json"]
    user_content = request_json["messages"][1]["content"]
    assert "cookie" not in user_content.lower() or "advertising" in user_content.lower()
    assert ADVERTISING_POLICY_TEXT.strip()[:40] in user_content


@pytest.mark.asyncio
async def test_advertising_sample_evidence_matches_policy_text(mock_settings):
    payload = advertising_analysis_payload()
    mock_post = AsyncMock(return_value=MagicMock(status_code=200, raise_for_status=MagicMock()))
    mock_post.return_value.json.return_value = openrouter_response(payload)

    with patch("app.services.openrouter.httpx.AsyncClient") as client_cls:
        client_cls.return_value.__aenter__.return_value.post = mock_post
        analysis = await extract_structured_policy_analysis(ADVERTISING_POLICY_TEXT)

    assert analysis.data_sharing.advertisers.value == "true"
    assert analysis.data_sharing.advertisers.evidence in ADVERTISING_POLICY_TEXT
    assert analysis.data_usage.advertising.evidence in ADVERTISING_POLICY_TEXT


@pytest.mark.asyncio
async def test_unclear_retention_sample_evidence_matches_policy_text(mock_settings):
    payload = unclear_retention_analysis_payload()
    mock_post = AsyncMock(return_value=MagicMock(status_code=200, raise_for_status=MagicMock()))
    mock_post.return_value.json.return_value = openrouter_response(payload)

    with patch("app.services.openrouter.httpx.AsyncClient") as client_cls:
        client_cls.return_value.__aenter__.return_value.post = mock_post
        analysis = await extract_structured_policy_analysis(UNCLEAR_RETENTION_POLICY_TEXT)

    assert analysis.other.retention_period_clarity.value == "unclear"
    assert analysis.other.retention_period_clarity.evidence in UNCLEAR_RETENTION_POLICY_TEXT


@pytest.mark.asyncio
async def test_invalid_json_retries_once_then_fails(mock_settings):
    bad_response = MagicMock(status_code=200, raise_for_status=MagicMock())
    bad_response.json.return_value = {
        "model": "openai/gpt-4o-mini",
        "choices": [{"message": {"content": "not-json"}}],
        "usage": {"prompt_tokens": 10, "completion_tokens": 5},
    }
    mock_post = AsyncMock(return_value=bad_response)

    with patch("app.services.openrouter.httpx.AsyncClient") as client_cls:
        client_cls.return_value.__aenter__.return_value.post = mock_post
        with pytest.raises(OpenRouterError, match="unparseable"):
            await extract_structured_policy_analysis("policy text")

    assert mock_post.call_count == 2


@pytest.mark.asyncio
async def test_missing_fields_retries_once_then_fails(mock_settings):
    incomplete = make_analysis_payload()
    del incomplete["data_sharing"]["advertisers"]

    good_response = MagicMock(status_code=200, raise_for_status=MagicMock())
    good_response.json.return_value = openrouter_response(incomplete)
    mock_post = AsyncMock(return_value=good_response)

    with patch("app.services.openrouter.httpx.AsyncClient") as client_cls:
        client_cls.return_value.__aenter__.return_value.post = mock_post
        with pytest.raises(OpenRouterError):
            await extract_structured_policy_analysis("policy text")

    assert mock_post.call_count == 2


@pytest.mark.asyncio
async def test_openrouter_http_failure(mock_settings):
    mock_post = AsyncMock(side_effect=httpx.HTTPError("upstream failure"))

    with patch("app.services.openrouter.httpx.AsyncClient") as client_cls:
        client_cls.return_value.__aenter__.return_value.post = mock_post
        with pytest.raises(OpenRouterError):
            await extract_structured_policy_analysis("policy text")

    assert mock_post.call_count == 2


@pytest.mark.asyncio
async def test_cached_response_skips_http_call(mock_settings):
    from app.services.openrouter import cache_analysis

    payload = advertising_analysis_payload()
    analysis = StructuredPolicyAnalysis.model_validate(payload)
    content_hash = "abc123"
    cache_analysis(content_hash, analysis)

    mock_post = AsyncMock()
    with patch("app.services.openrouter.httpx.AsyncClient") as client_cls:
        client_cls.return_value.__aenter__.return_value.post = mock_post
        result = await extract_structured_policy_analysis(
            ADVERTISING_POLICY_TEXT,
            content_hash=content_hash,
        )

    assert result == get_cached_analysis(content_hash)
    mock_post.assert_not_called()


@pytest.mark.asyncio
async def test_normalizes_boolean_values_before_validation(mock_settings):
    payload = advertising_analysis_payload()
    for section in payload.values():
        for claim in section.values():
            if claim["value"] == "true":
                claim["value"] = True
            elif claim["value"] == "false":
                claim["value"] = False

    mock_post = AsyncMock(return_value=MagicMock(status_code=200, raise_for_status=MagicMock()))
    mock_post.return_value.json.return_value = openrouter_response(payload)

    with patch("app.services.openrouter.httpx.AsyncClient") as client_cls:
        client_cls.return_value.__aenter__.return_value.post = mock_post
        analysis = await extract_structured_policy_analysis(ADVERTISING_POLICY_TEXT)

    assert analysis.data_sharing.advertisers.value == "true"


@pytest.mark.asyncio
async def test_pydantic_rejects_score_field():
    payload = advertising_analysis_payload()
    payload["privacy_score"] = 42
    with pytest.raises(ValidationError):
        StructuredPolicyAnalysis.model_validate(payload)
