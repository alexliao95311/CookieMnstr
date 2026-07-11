from tests.test_scans import _valid_scan_payload


def test_list_websites_returns_submitted_scan(client):
    client.post("/api/scans", json=_valid_scan_payload("listed-example.com"))

    response = client.get("/api/websites")
    assert response.status_code == 200
    body = response.json()
    assert any(entry["domain"] == "listed-example.com" for entry in body)


def test_get_website_profile_returns_score_breakdown(client):
    client.post("/api/scans", json=_valid_scan_payload("profile-example.com"))

    response = client.get("/api/websites/profile-example.com")
    assert response.status_code == 200
    body = response.json()
    assert body["domain"] == "profile-example.com"
    assert body["score"] == 91
    assert body["scoreBreakdown"]["finalScore"] == 91
    assert len(body["warnings"]) == 1
    assert body["behaviorPolicyFindings"] == []


def test_get_website_scans_returns_history(client):
    client.post("/api/scans", json=_valid_scan_payload("history-example.com"))

    response = client.get("/api/websites/history-example.com/scans")
    assert response.status_code == 200
    body = response.json()
    assert len(body) == 1
    assert body[0]["score"] == 91


def test_get_website_profile_rejects_invalid_domain(client):
    response = client.get("/api/websites/not%20valid")
    assert response.status_code == 422


def test_get_website_profile_returns_404_for_unknown_domain(client):
    response = client.get("/api/websites/unknown-example.com")
    assert response.status_code == 404
