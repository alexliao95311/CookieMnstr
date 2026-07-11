from dataclasses import dataclass

from app.schemas.website import WebsiteSummary


@dataclass
class RankingEntry:
    website: WebsiteSummary
    rank: int


def build_rankings(websites: list[WebsiteSummary], category: str | None = None) -> list[RankingEntry]:
    """Ranks websites by score (descending), optionally filtered to one category."""
    filtered = [w for w in websites if category is None or w.category == category]
    ordered = sorted(filtered, key=lambda w: w.score, reverse=True)
    return [RankingEntry(website=website, rank=index + 1) for index, website in enumerate(ordered)]
