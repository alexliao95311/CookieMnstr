from datetime import datetime, timezone

from app.schemas.website import WebsiteSummary
from app.services.ranking import build_rankings

NOW = datetime.now(timezone.utc)


def _summary(domain: str, category: str, score: int) -> WebsiteSummary:
    return WebsiteSummary(
        domain=domain,
        display_name=domain,
        category=category,
        score=score,
        grade="A" if score >= 90 else "C",
        last_scanned_at=NOW,
    )


def test_orders_by_score_descending():
    websites = [_summary("low.com", "news", 40), _summary("high.com", "news", 95)]
    rankings = build_rankings(websites)
    assert [entry.website.domain for entry in rankings] == ["high.com", "low.com"]
    assert [entry.rank for entry in rankings] == [1, 2]


def test_filters_by_category():
    websites = [
        _summary("shop.com", "ecommerce", 80),
        _summary("news.com", "news", 90),
    ]
    rankings = build_rankings(websites, category="news")
    assert len(rankings) == 1
    assert rankings[0].website.domain == "news.com"
