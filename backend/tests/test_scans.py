def _valid_scan_payload(domain: str = "example.com") -> dict:
    return {
        "domain": domain,
        "scanned_at": "2026-07-10T12:00:00Z",
        "cookie_summary": {
            "total": 2,
            "by_category": {
                "essential": 1,
                "preferences": 0,
                "analytics": 0,
                "advertising": 1,
                "unknown": 0,
            },
            "third_party_count": 1,
            "persistent_over_one_year_count": 0,
            "insecure_count": 0,
        },
        "trackers": [{"id": "meta-pixel", "name": "Meta Pixel", "category": "advertising"}],
        "consent_banner": {"detected": True, "signals": []},
        "policy_best": {"url": "https://example.com/privacy", "score": 90},
        "final_score": 91,
        "grade": "A",
        "deductions": [
            {
                "rule_id": "TRACKER_ADVERTISING",
                "points": 3,
                "explanation": "1 advertising tracker(s) detected",
                "evidence": "Meta Pixel",
                "confidence": "high",
            }
        ],
    }


def test_submit_scan_accepts_sanitized_payload(client):
    response = client.post("/api/scans", json=_valid_scan_payload())
    assert response.status_code == 201
    body = response.json()
    assert body["final_score"] == 91
    assert body["grade"] == "A"
    assert body["findings"][0]["rule_id"] == "TRACKER_ADVERTISING"


def test_submit_scan_rejects_cookie_value_field(client):
    payload = _valid_scan_payload()
    payload["cookie_summary"]["value"] = "secret"
    response = client.post("/api/scans", json=payload)
    assert response.status_code == 422


def test_submit_scan_rejects_nested_token_field(client):
    payload = _valid_scan_payload()
    payload["trackers"][0]["token"] = "abc123"
    response = client.post("/api/scans", json=payload)
    assert response.status_code == 422
