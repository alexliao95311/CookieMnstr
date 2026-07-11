import hashlib
import ipaddress
import re
import socket
from urllib.parse import urlparse

import httpx

MAX_RESPONSE_BYTES = 5 * 1024 * 1024
MAX_REDIRECTS = 3
REQUEST_TIMEOUT_SECONDS = 10.0
ALLOWED_SCHEMES = {"http", "https"}
BLOCKED_HOSTNAMES = {"localhost", "localhost.localdomain"}
HTML_CONTENT_TYPES = ("text/html", "application/xhtml+xml")


class PolicyFetchError(ValueError):
    """Raised when a policy page cannot be fetched safely."""


class UnsafeUrlError(PolicyFetchError):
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
    """Validates a policy URL against SSRF risks: scheme allowlist, blocked
    hostnames, and DNS resolution to public addresses only."""
    parsed = urlparse(url)
    if parsed.scheme not in ALLOWED_SCHEMES:
        raise UnsafeUrlError(f"Unsupported URL scheme: {parsed.scheme}")
    if not parsed.hostname:
        raise UnsafeUrlError("URL is missing a hostname")

    hostname = parsed.hostname.lower().rstrip(".")
    if hostname in BLOCKED_HOSTNAMES or hostname.endswith(".localhost"):
        raise UnsafeUrlError(f"URL hostname is not allowed: {hostname}")

    try:
        if _is_blocked_ip(hostname):
            raise UnsafeUrlError(f"URL resolves to a disallowed address: {hostname}")
    except ValueError:
        pass

    try:
        resolved = socket.getaddrinfo(hostname, None)
    except socket.gaierror as exc:
        raise UnsafeUrlError(f"Could not resolve hostname: {hostname}") from exc

    for _, _, _, _, sockaddr in resolved:
        ip = sockaddr[0]
        if _is_blocked_ip(ip):
            raise UnsafeUrlError(f"URL resolves to a disallowed address: {ip}")

    return url


def _validate_content_type(content_type: str | None) -> None:
    if not content_type:
        raise PolicyFetchError("Policy response is missing a Content-Type header")
    media_type = content_type.split(";", 1)[0].strip().lower()
    if media_type not in HTML_CONTENT_TYPES:
        raise PolicyFetchError(f"Unsupported policy content type: {media_type}")


async def fetch_policy_html(url: str) -> str:
    """Safely fetches a public HTML policy page with SSRF protections,
    redirect limits, response-size limits, and request timeouts."""
    assert_safe_url(url)

    try:
        async with httpx.AsyncClient(
            follow_redirects=True,
            max_redirects=MAX_REDIRECTS,
            timeout=REQUEST_TIMEOUT_SECONDS,
        ) as client:
            async with client.stream("GET", url) as response:
                response.raise_for_status()
                for redirect_url in (str(item.url) for item in response.history):
                    assert_safe_url(redirect_url)
                assert_safe_url(str(response.url))
                _validate_content_type(response.headers.get("content-type"))

                chunks: list[bytes] = []
                total_bytes = 0
                async for chunk in response.aiter_bytes():
                    total_bytes += len(chunk)
                    if total_bytes > MAX_RESPONSE_BYTES:
                        raise PolicyFetchError("Policy page exceeded the maximum allowed response size")
                    chunks.append(chunk)
    except httpx.TimeoutException as exc:
        raise PolicyFetchError("Policy page request timed out") from exc
    except httpx.TooManyRedirects as exc:
        raise PolicyFetchError("Policy page exceeded the maximum number of redirects") from exc

    return b"".join(chunks).decode(response.encoding or "utf-8", errors="replace")
