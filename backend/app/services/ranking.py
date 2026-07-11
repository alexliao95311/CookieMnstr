from dataclasses import dataclass
from datetime import datetime, timedelta, timezone

from app.models.scan import Scan
from app.models.website import Website
from app.schemas.website import WebsiteSummary

RECENT_SCAN_MAX_AGE = timedelta(days=90)

CATEGORY_ALIASES = {
    "shopping": "ecommerce",
    "ecommerce": "ecommerce",
    "social": "social",
    "news": "news",
    "finance": "finance",
    "productivity": "productivity",
}


def normalize_ranking_category(category: str | None) -> str | None:
    if category is None:
        return None
    normalized = category.strip().lower()
    return CATEGORY_ALIASES.get(normalized, normalized)


def category_display_name(category: str) -> str:
    labels = {
        "ecommerce": "shopping",
        "social": "social",
        "news": "news",
        "finance": "finance",
        "productivity": "productivity",
    }
    return labels.get(category, category.replace("_", " "))


@dataclass
class RankingEntry:
    website: WebsiteSummary
    rank: int
    tied_count: int = 1


@dataclass
class RankingResult:
    category: str | None
    entries: list[RankingEntry]
    total_ranked: int
    excluded_insufficient_evidence: int


def scan_has_sufficient_evidence(scan: Scan) -> bool:
    raw = scan.raw_summary or {}
    cookie_summary = raw.get("cookie_summary", {})
    trackers = raw.get("trackers", [])
    policy_best = raw.get("policy_best")
    findings = scan.findings or []

    if int(cookie_summary.get("total", 0)) > 0:
        return True
    if len(trackers) > 0:
        return True
    if policy_best and policy_best.get("url"):
        return True
    if len(findings) > 0:
        return True
    return False


def is_recent_scan(scan: Scan, *, now: datetime | None = None) -> bool:
    reference = now or datetime.now(timezone.utc)
    scanned_at = scan.created_at
    if scanned_at.tzinfo is None:
        scanned_at = scanned_at.replace(tzinfo=timezone.utc)
    return reference - scanned_at <= RECENT_SCAN_MAX_AGE


def has_valid_score(website: Website, scan: Scan) -> bool:
    score = website.current_score if website.current_score is not None else scan.score
    return score is not None and 0 <= int(score) <= 100


def is_rankable(website: Website, scan: Scan | None, *, now: datetime | None = None) -> bool:
    if scan is None:
        return False
    if not is_recent_scan(scan, now=now):
        return False
    if not has_valid_score(website, scan):
        return False
    return scan_has_sufficient_evidence(scan)


def build_rankings(
    websites: list[WebsiteSummary],
    *,
    category: str | None = None,
) -> list[RankingEntry]:
    """Ranks eligible websites by score (descending) with competition-style ties."""
    normalized_category = normalize_ranking_category(category)
    filtered = [
        website
        for website in websites
        if normalized_category is None or website.category == normalized_category
    ]
    ordered = sorted(filtered, key=lambda website: (-website.score, website.domain))

    entries: list[RankingEntry] = []
    for index, website in enumerate(ordered):
        if index > 0 and website.score == ordered[index - 1].score:
            rank = entries[-1].rank
            entries[-1].tied_count += 1
            entries.append(RankingEntry(website=website, rank=rank, tied_count=1))
        else:
            entries.append(RankingEntry(website=website, rank=index + 1, tied_count=1))
    return entries


def build_ranking_result(
    websites: list[WebsiteSummary],
    *,
    category: str | None = None,
) -> RankingResult:
    normalized_category = normalize_ranking_category(category)
    entries = build_rankings(websites, category=normalized_category)
    return RankingResult(
        category=normalized_category,
        entries=entries,
        total_ranked=len(entries),
        excluded_insufficient_evidence=0,
    )


def category_rank_for_domain(
    websites: list[WebsiteSummary],
    *,
    domain: str,
    category: str,
) -> tuple[int | None, int]:
    entries = build_rankings(websites, category=category)
    total = len(entries)
    for entry in entries:
        if entry.website.domain == domain:
            return entry.rank, total
    return None, total
