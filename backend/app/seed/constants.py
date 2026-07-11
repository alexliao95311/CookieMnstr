"""Demonstration and automated-scan allowlist constants.

Only fictional *-demo.com domains are allowlisted for automated scanning.
Real company domains must never be scanned or seeded with fabricated scores.
"""

DEMO_DOMAINS: frozenset[str] = frozenset(
    {
        "transparent-demo.com",
        "questionable-demo.com",
        "news-demo.com",
        "finance-demo.com",
        "productivity-demo.com",
        "clean-demo.com",
        "analytics-demo.com",
        "banner-demo.com",
        "mismatch-demo.com",
        "social-demo.com",
        "ecommerce-demo.com",
        "minimal-demo.com",
        "tracker-heavy-demo.com",
        "consent-demo.com",
        "privacy-strong-demo.com",
        "retail-demo.com",
        "media-demo.com",
        "health-demo.com",
    }
)

# Hackathon demo allowlist: fictional domains only.
AUTOMATED_SCAN_ALLOWLIST: frozenset[str] = DEMO_DOMAINS

# Fixture pages used by tests and optional local scanning workflows.
FIXTURE_SCAN_DOMAINS: dict[str, str] = {
    "clean-demo.com": "clean-site",
    "analytics-demo.com": "analytics-heavy",
    "banner-demo.com": "manipulative-banner",
    "mismatch-demo.com": "policy-mismatch",
}

SCAN_SOURCE_LABELS = {
    "automated": "Automated scanner",
    "extension": "Extension-contributed scan",
    "seed": "Seeded demonstration data",
}


def is_demo_domain(domain: str) -> bool:
    return domain in DEMO_DOMAINS


def scan_source_label(source: str) -> str:
    return SCAN_SOURCE_LABELS.get(source, source.replace("_", " ").title())
