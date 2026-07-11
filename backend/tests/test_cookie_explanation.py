from unittest.mock import AsyncMock, MagicMock, patch

import httpx
import pytest

from app.services.openrouter import (
    OpenRouterError,
    clear_cookie_purpose_cache,
    explain_cookie_purpose,
    get_cached_cookie_purpose,
)


def openrouter_response(purpose: str) -> dict:
    import json

    return {
        "model": "openai/gpt-4o-mini",
        "choices": [{"message": {"content": json.dumps({"purpose": purpose})}}],
        "usage": {"prompt_tokens": 40, "completion_tokens": 20},
    }


@pytest.fixture(autouse=True)
def reset_cache():
    clear_cookie_purpose_cache()
    yield
    clear_cookie_purpose_cache()


@pytest.fixture()
def mock_settings(monkeypatch):
    settings = MagicMock()
    settings.openrouter_api_key = "test-key"
    settings.openrouter_model = "openai/gpt-4o-mini"
    monkeypatch.setattr("app.services.openrouter.get_settings", lambda: settings)
    return settings


@pytest.mark.asyncio
async def test_requires_api_key(monkeypatch):
    settings = MagicMock()
    settings.openrouter_api_key = ""
    monkeypatch.setattr("app.services.openrouter.get_settings", lambda: settings)

    with pytest.raises(OpenRouterError, match="OPENROUTER_API_KEY"):
        await explain_cookie_purpose("__weird_custom_cookie")


@pytest.mark.asyncio
async def test_returns_model_purpose_and_caches_it(mock_settings):
    mock_post = AsyncMock(return_value=MagicMock(status_code=200, raise_for_status=MagicMock()))
    mock_post.return_value.json.return_value = openrouter_response(
        "Likely stores a custom session identifier for this site."
    )

    with patch("app.services.openrouter.httpx.AsyncClient") as client_cls:
        client_cls.return_value.__aenter__.return_value.post = mock_post
        purpose = await explain_cookie_purpose("acme_sess_id", domain="example.com")

    assert purpose == "Likely stores a custom session identifier for this site."
    assert get_cached_cookie_purpose("acme_sess_id") == purpose
    mock_post.assert_called_once()


@pytest.mark.asyncio
async def test_second_call_uses_cache_and_skips_http(mock_settings):
    mock_post = AsyncMock(return_value=MagicMock(status_code=200, raise_for_status=MagicMock()))
    mock_post.return_value.json.return_value = openrouter_response("A custom cookie.")

    with patch("app.services.openrouter.httpx.AsyncClient") as client_cls:
        client_cls.return_value.__aenter__.return_value.post = mock_post
        await explain_cookie_purpose("acme_sess_id")
        await explain_cookie_purpose("acme_sess_id")

    mock_post.assert_called_once()


@pytest.mark.asyncio
async def test_raises_on_unparseable_response(mock_settings):
    bad_response = MagicMock(status_code=200, raise_for_status=MagicMock())
    bad_response.json.return_value = {
        "choices": [{"message": {"content": "not json"}}],
    }
    mock_post = AsyncMock(return_value=bad_response)

    with patch("app.services.openrouter.httpx.AsyncClient") as client_cls:
        client_cls.return_value.__aenter__.return_value.post = mock_post
        with pytest.raises(OpenRouterError):
            await explain_cookie_purpose("some_cookie")


@pytest.mark.asyncio
async def test_raises_on_http_failure(mock_settings):
    mock_post = AsyncMock(side_effect=httpx.HTTPError("upstream failure"))

    with patch("app.services.openrouter.httpx.AsyncClient") as client_cls:
        client_cls.return_value.__aenter__.return_value.post = mock_post
        with pytest.raises(OpenRouterError):
            await explain_cookie_purpose("some_cookie")


def test_explain_cookie_route_returns_purpose(client, mock_settings):
    with patch(
        "app.routes.cookies.explain_cookie_purpose",
        new=AsyncMock(return_value="Appears to store a custom preference value."),
    ):
        response = client.post("/api/cookies/explain", json={"name": "acme_pref", "domain": "example.com"})

    assert response.status_code == 200
    body = response.json()
    assert body["name"] == "acme_pref"
    assert body["purpose"] == "Appears to store a custom preference value."
    assert body["cached"] is False


def test_explain_cookie_route_rejects_blank_name(client):
    response = client.post("/api/cookies/explain", json={"name": "   "})
    assert response.status_code == 422


def test_explain_cookie_route_surfaces_openrouter_error(client, mock_settings):
    with patch(
        "app.routes.cookies.explain_cookie_purpose",
        new=AsyncMock(side_effect=OpenRouterError("OPENROUTER_API_KEY is not configured")),
    ):
        response = client.post("/api/cookies/explain", json={"name": "acme_pref"})

    assert response.status_code == 502
