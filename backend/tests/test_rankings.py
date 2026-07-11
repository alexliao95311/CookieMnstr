from datetime import datetime, timezone

from app.schemas.website import WebsiteSummary
from app.services.ranking import (
    build_rankings,
    category_display_name,
    category_rank_for_domain,
    is_rankable,
    normalize_ranking_category,
    scan_has_sufficient_evidence,
)
from app.services.policy_change_comparator import compare_structured_policies, has_meaningful_changes
from tests.test_openrouter import _claim, make_analysis_payload
from tests.test_scans import _valid_scan_payload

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


def test_handles_tied_scores_with_competition_ranking():
    websites = [
        _summary("first.com", "ecommerce", 90),
        _summary("second.com", "ecommerce", 90),
        _summary("third.com", "ecommerce", 80),
    ]
    rankings = build_rankings(websites)
    assert [entry.rank for entry in rankings] == [1, 1, 3]


def test_filters_by_category():
    websites = [
        _summary("shop.com", "ecommerce", 80),
        _summary("news.com", "news", 90),
    ]
    rankings = build_rankings(websites, category="news")
    assert len(rankings) == 1
    assert rankings[0].website.domain == "news.com"


def test_missing_category_returns_empty_rankings():
    websites = [_summary("shop.com", "ecommerce", 80)]
    rankings = build_rankings(websites, category="finance")
    assert rankings == []


def test_category_alias_shopping_maps_to_ecommerce():
    assert normalize_ranking_category("shopping") == "ecommerce"
    assert category_display_name("ecommerce") == "shopping"


def test_category_rank_for_domain():
    websites = [
        _summary("a.com", "ecommerce", 95),
        _summary("b.com", "ecommerce", 90),
        _summary("c.com", "ecommerce", 90),
        _summary("d.com", "news", 99),
    ]
    rank, total = category_rank_for_domain(websites, domain="c.com", category="ecommerce")
    assert rank == 2
    assert total == 3


def test_insufficient_evidence_scan_is_not_rankable(client, db_session):
    from app.models.website import Website
    from app.models.scan import Scan

    website = Website(domain="sparse.com", display_name="Sparse", category="news")
    db_session.add(website)
    db_session.flush()
    scan = Scan(
        website_id=website.id,
        source="extension",
        raw_summary={
            "cookie_summary": {"total": 0, "by_category": {}, "third_party_count": 0, "persistent_over_one_year_count": 0},
            "trackers": [],
            "consent_banner": {"detected": False, "signals": []},
        },
        score=80,
        grade="B",
    )
    db_session.add(scan)
    db_session.commit()
    assert scan_has_sufficient_evidence(scan) is False
    assert is_rankable(website, scan) is False


def test_policy_field_added():
    previous = make_analysis_payload()
    current = make_analysis_payload(
        data_usage={
            "ai_or_model_training": _claim("true", "We may use data to train models.", "high"),
        }
    )
    changes = compare_structured_policies(previous, current)
    assert any(change.change_type == "ai_training_added" for change in changes)
    assert has_meaningful_changes(changes)


def test_policy_field_removed():
    previous = make_analysis_payload(
        user_rights={
            "deletion": _claim("true", "You may request deletion of your data.", "high"),
        }
    )
    current = make_analysis_payload(
        user_rights={
            "deletion": _claim("not_mentioned", "", "low"),
        }
    )
    changes = compare_structured_policies(previous, current)
    assert any(change.change_type == "deletion_right_removed" for change in changes)


def test_no_meaningful_policy_change():
    payload = make_analysis_payload(
        data_sharing={
            "advertisers": _claim("true", "We share with advertisers.", "high"),
        }
    )
    changes = compare_structured_policies(payload, payload)
    assert changes == []
    assert has_meaningful_changes(changes) is False


def test_score_history_and_policy_timeline_integration(client, db_session):
    from app.models.policy_version import PolicyVersion
    from app.models.website import Website

    website = Website(domain="history-demo.com", display_name="History Demo", category="ecommerce")
    db_session.add(website)
    db_session.flush()

    for score, day in [(88, 1), (91, 2), (85, 3)]:
        scan_payload = _valid_scan_payload("history-demo.com")
        scan_payload["final_score"] = score
        scan_payload["grade"] = "B" if score < 90 else "A"
        scan_payload["scanned_at"] = f"2026-07-{day:02d}T12:00:00Z"
        client.post("/api/scans", json=scan_payload)

    v1 = make_analysis_payload()
    v2 = make_analysis_payload(
        data_sharing={"advertisers": _claim("true", "We share data with advertising partners.", "high")}
    )
    db_session.add_all(
        [
            PolicyVersion(
                website_id=website.id,
                policy_url="https://history-demo.com/privacy-v1",
                content_hash="hash-1",
                raw_text="v1",
                structured_analysis={**v1, "summary": "baseline"},
            ),
            PolicyVersion(
                website_id=website.id,
                policy_url="https://history-demo.com/privacy-v2",
                content_hash="hash-2",
                raw_text="v2",
                structured_analysis={**v2, "summary": "advertising added"},
            ),
        ]
    )
    db_session.commit()

    score_response = client.get("/api/websites/history-demo.com/score-history")
    assert score_response.status_code == 200
    scores = [point["score"] for point in score_response.json()]
    assert scores == [88, 91, 85]

    policy_response = client.get("/api/websites/history-demo.com/policy-history")
    assert policy_response.status_code == 200
    events = policy_response.json()["events"]
    assert len(events) == 1
    assert events[0]["changes"][0]["changeType"] == "advertising_sharing_added"

    profile = client.get("/api/websites/history-demo.com").json()
    assert profile["categoryRank"]["isRankable"] is True
    assert profile["categoryRank"]["rank"] == 1
    assert profile["categoryRank"]["totalInCategory"] == 1

    rankings = client.get("/api/rankings?category=shopping")
    assert rankings.status_code == 200
    body = rankings.json()
    assert body["category"] == "ecommerce"
    assert body["categoryLabel"] == "shopping"
    assert any(entry["domain"] == "history-demo.com" for entry in body["entries"])
