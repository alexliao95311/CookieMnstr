import ipaddress
import socket
from urllib.parse import urlparse

import httpx

MAX_RESPONSE_BYTES = 5 * 1024 * 1024
MAX_REDIRECTS = 3
REQUEST_TIMEOUT_SECONDS = 10.0
ALLOWED_SCHEMES = {"http", "https"}


class UnsafeUrlError(ValueError):
    """Raised when a policy URL resolves to a disallowed destination."""


def _is_blocked_ip(ip: str) -> bool:
    address = ipaddress.ip_address(ip)
    return (
        address.is_private
        or address.is_loopback
        or address.is_link_local
        or address.is_multicast
        or address.is_reserved
        or address.is_unspecified
    )


def assert_safe_url(url: str) -> str:
    """Validates a policy URL against SSRF risks: scheme allowlist, and DNS
    resolution to a public, non-metadata, non-private address only."""
    parsed = urlparse(url)
    if parsed.scheme not in ALLOWED_SCHEMES:
        raise UnsafeUrlError(f"Unsupported URL scheme: {parsed.scheme}")
    if not parsed.hostname:
        raise UnsafeUrlError("URL is missing a hostname")

    try:
        resolved = socket.getaddrinfo(parsed.hostname, None)
    except socket.gaierror as exc:
        raise UnsafeUrlError(f"Could not resolve hostname: {parsed.hostname}") from exc

    for family, _, _, _, sockaddr in resolved:
        ip = sockaddr[0]
        if _is_blocked_ip(ip):
            raise UnsafeUrlError(f"URL resolves to a disallowed address: {ip}")

    return url


async def fetch_policy_html(url: str) -> str:
    """Safely fetches a public policy page, enforcing an SSRF-safe hostname,
    a redirect limit, a response-size limit, and a request timeout."""
    assert_safe_url(url)

    async with httpx.AsyncClient(
        follow_redirects=True,
        max_redirects=MAX_REDIRECTS,
        timeout=REQUEST_TIMEOUT_SECONDS,
    ) as client:
        async with client.stream("GET", url) as response:
            response.raise_for_status()
            for redirect_url in (str(r.url) for r in response.history):
                assert_safe_url(redirect_url)
            assert_safe_url(str(response.url))

            chunks: list[bytes] = []
            total_bytes = 0
            async for chunk in response.aiter_bytes():
                total_bytes += len(chunk)
                if total_bytes > MAX_RESPONSE_BYTES:
                    raise ValueError("Policy page exceeded the maximum allowed response size")
                chunks.append(chunk)

    return b"".join(chunks).decode(response.encoding or "utf-8", errors="replace")
