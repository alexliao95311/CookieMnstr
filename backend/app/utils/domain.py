import re
from urllib.parse import urlparse

_DOMAIN_RE = re.compile(
    r"^(?!-)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.(?!-)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*$",
    re.IGNORECASE,
)


class InvalidDomainError(ValueError):
    pass


def normalize_domain(domain: str) -> str:
    cleaned = domain.strip().lower()
    if not cleaned:
        raise InvalidDomainError("Domain is required")

    if "://" in cleaned or cleaned.startswith("//"):
        hostname = urlparse(cleaned).hostname
        if not hostname:
            raise InvalidDomainError("Domain must be a valid hostname")
        cleaned = hostname.lower()

    cleaned = cleaned.split("/")[0].split(":")[0].rstrip(".")
    if cleaned.startswith("www."):
        cleaned = cleaned[4:]

    return cleaned


def validate_domain(domain: str) -> str:
    normalized = normalize_domain(domain)
    if len(normalized) > 253 or ".." in normalized:
        raise InvalidDomainError("Domain is too long or malformed")
    if not _DOMAIN_RE.fullmatch(normalized):
        raise InvalidDomainError("Domain must be a valid hostname")
    return normalized
