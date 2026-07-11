from contextlib import asynccontextmanager
from unittest.mock import AsyncMock, MagicMock

import httpx
import pytest

from app.services.policy_fetcher import PolicyFetchError, UnsafeUrlError, assert_safe_url, fetch_policy_html


def test_rejects_disallowed_scheme():
    with pytest.raises(UnsafeUrlError):
        assert_safe_url("ftp://example.com/privacy")


def test_rejects_loopback_address():
    with pytest.raises(UnsafeUrlError):
        assert_safe_url("http://127.0.0.1/privacy")


def test_rejects_localhost_hostname():
    with pytest.raises(UnsafeUrlError):
        assert_safe_url("http://localhost/privacy")


def test_rejects_link_local_metadata_address():
    with pytest.raises(UnsafeUrlError):
        assert_safe_url("http://169.254.169.254/latest/meta-data/")


def test_rejects_private_network_address():
    with pytest.raises(UnsafeUrlError):
        assert_safe_url("http://10.0.0.5/privacy")


def test_allows_public_ip_literal():
    assert assert_safe_url("http://8.8.8.8/privacy") == "http://8.8.8.8/privacy"


class _MockStreamResponse:
    def __init__(
        self,
        *,
        url: str,
        content: bytes,
        content_type: str = "text/html; charset=utf-8",
        history: list | None = None,
        encoding: str = "utf-8",
    ) -> None:
        self.url = httpx.URL(url)
        self.history = history or []
        self.headers = httpx.Headers({"content-type": content_type})
        self.encoding = encoding
        self._content = content

    def raise_for_status(self) -> None:
        return None

    async def aiter_bytes(self):
        yield self._content


def _mock_client(response: _MockStreamResponse):
    @asynccontextmanager
    async def stream(_method: str, _url: str):
        yield response

    client = MagicMock()
    client.stream = stream
    return client


@pytest.mark.asyncio
async def test_fetch_policy_html_returns_html_body(monkeypatch):
    response = _MockStreamResponse(
        url="https://example.com/privacy",
        content=b"<html><body><p>Privacy policy</p></body></html>",
    )
    monkeypatch.setattr(
        "app.services.policy_fetcher.httpx.AsyncClient",
        lambda **kwargs: _AsyncClientContext(_mock_client(response)),
    )

    html = await fetch_policy_html("https://example.com/privacy")
    assert "Privacy policy" in html


@pytest.mark.asyncio
async def test_fetch_policy_html_rejects_redirect_to_private_ip(monkeypatch):
    redirect = MagicMock()
    redirect.url = "http://127.0.0.1/private"
    response = _MockStreamResponse(
        url="https://example.com/privacy",
        content=b"<html></html>",
        history=[redirect],
    )
    monkeypatch.setattr(
        "app.services.policy_fetcher.httpx.AsyncClient",
        lambda **kwargs: _AsyncClientContext(_mock_client(response)),
    )

    with pytest.raises(UnsafeUrlError):
        await fetch_policy_html("https://example.com/privacy")


@pytest.mark.asyncio
async def test_fetch_policy_html_rejects_oversized_response(monkeypatch):
    response = _MockStreamResponse(url="https://example.com/privacy", content=b"x" * 10)

    async def aiter_bytes():
        yield b"x" * (5 * 1024 * 1024)
        yield b"overflow"

    response.aiter_bytes = aiter_bytes
    monkeypatch.setattr(
        "app.services.policy_fetcher.httpx.AsyncClient",
        lambda **kwargs: _AsyncClientContext(_mock_client(response)),
    )

    with pytest.raises(PolicyFetchError, match="maximum allowed response size"):
        await fetch_policy_html("https://example.com/privacy")


@pytest.mark.asyncio
async def test_fetch_policy_html_rejects_invalid_content_type(monkeypatch):
    response = _MockStreamResponse(
        url="https://example.com/privacy",
        content=b"%PDF-1.4",
        content_type="application/pdf",
    )
    monkeypatch.setattr(
        "app.services.policy_fetcher.httpx.AsyncClient",
        lambda **kwargs: _AsyncClientContext(_mock_client(response)),
    )

    with pytest.raises(PolicyFetchError, match="Unsupported policy content type"):
        await fetch_policy_html("https://example.com/privacy")


@pytest.mark.asyncio
async def test_fetch_policy_html_rejects_timeout(monkeypatch):
    class _TimeoutClient:
        @asynccontextmanager
        async def stream(self, _method: str, _url: str):
            raise httpx.TimeoutException("timed out")
            yield  # pragma: no cover

        async def __aenter__(self):
            return self

        async def __aexit__(self, *_args):
            return None

    monkeypatch.setattr("app.services.policy_fetcher.httpx.AsyncClient", lambda **kwargs: _TimeoutClient())

    with pytest.raises(PolicyFetchError, match="timed out"):
        await fetch_policy_html("https://example.com/privacy")


class _AsyncClientContext:
    def __init__(self, client) -> None:
        self._client = client

    async def __aenter__(self):
        return self._client

    async def __aexit__(self, *_args):
        return None
