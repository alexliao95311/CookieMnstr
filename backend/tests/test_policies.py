from unittest.mock import AsyncMock

import pytest
from sqlalchemy import select

from app.models.policy_version import PolicyVersion
from app.schemas.structured_policy import StructuredPolicyAnalysis
from tests.test_openrouter import advertising_analysis_payload, unclear_retention_analysis_payload


PRIVACY_HTML = """
<html>
  <body>
    <main><h1>Privacy Policy</h1><p>We use cookies for analytics.</p></main>
    <footer>All rights reserved</footer>
  </body>
</html>
"""


@pytest.fixture()
def mock_fetch(monkeypatch):
    fetch = AsyncMock(return_value=PRIVACY_HTML)
    monkeypatch.setattr("app.routes.policies.fetch_policy_html", fetch)
    return fetch


@pytest.fixture()
def mock_analysis(monkeypatch):
    analysis = StructuredPolicyAnalysis.model_validate(advertising_analysis_payload())

    async def _analyze(policy_text: str, *, content_hash: str | None = None):
        return analysis

    monkeypatch.setattr("app.routes.policies.extract_structured_policy_analysis", _analyze)
    return analysis


def test_analyze_policy_saves_new_version(client, db_session, mock_fetch, mock_analysis):
    response = client.post(
        "/api/policies/analyze",
        json={"domain": "example.com", "policy_url": "https://example.com/privacy"},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["policyUrl"] == "https://example.com/privacy"
    assert body["characterCount"] > 0
    assert body["changed"] is True
    assert "Privacy Policy" in body["textPreview"]
    assert body["structuredAnalysis"]["dataSharing"]["advertisers"]["value"] == "true"
    assert body["analysisCached"] is False

    versions = list(db_session.execute(select(PolicyVersion)).scalars().all())
    assert len(versions) == 1
    assert versions[0].policy_url == "https://example.com/privacy"
    assert "analytics" in versions[0].raw_text
    assert versions[0].structured_analysis["data_sharing"]["advertisers"]["value"] == "true"


def test_analyze_policy_does_not_duplicate_unchanged_content(client, db_session, mock_fetch, mock_analysis):
    payload = {"domain": "example.com", "policy_url": "https://example.com/privacy"}

    first = client.post("/api/policies/analyze", json=payload)
    second = client.post("/api/policies/analyze", json=payload)

    assert first.status_code == 200
    assert second.status_code == 200
    assert first.json()["changed"] is True
    assert second.json()["changed"] is False
    assert second.json()["analysisCached"] is True

    versions = list(db_session.execute(select(PolicyVersion)).scalars().all())
    assert len(versions) == 1


def test_analyze_policy_creates_new_version_when_content_changes(client, db_session, mock_fetch, mock_analysis):
    payload = {"domain": "example.com", "policy_url": "https://example.com/privacy"}
    client.post("/api/policies/analyze", json=payload)

    mock_fetch.return_value = "<html><body><p>Updated retention language.</p></body></html>"
    response = client.post("/api/policies/analyze", json=payload)

    assert response.status_code == 200
    assert response.json()["changed"] is True

    versions = list(db_session.execute(select(PolicyVersion)).scalars().all())
    assert len(versions) == 2
    assert versions[0].content_hash != versions[1].content_hash


def test_analyze_policy_rejects_localhost_url(client):
    response = client.post(
        "/api/policies/analyze",
        json={"domain": "example.com", "policy_url": "http://localhost/privacy"},
    )
    assert response.status_code == 400
    detail = response.json()["detail"].lower()
    assert "not allowed" in detail or "disallowed" in detail


def test_analyze_policy_rejects_invalid_domain(client, mock_fetch, mock_analysis):
    response = client.post(
        "/api/policies/analyze",
        json={"domain": "not a domain", "policy_url": "https://example.com/privacy"},
    )
    assert response.status_code == 422
    mock_fetch.assert_not_called()


def test_analyze_policy_returns_unclear_retention_analysis(client, mock_fetch, monkeypatch):
    retention_html = "<html><body><p>Retention periods may vary depending on the type of data.</p></body></html>"
    mock_fetch.return_value = retention_html
    analysis = StructuredPolicyAnalysis.model_validate(unclear_retention_analysis_payload())

    async def _analyze(policy_text: str, *, content_hash: str | None = None):
        return analysis

    monkeypatch.setattr("app.routes.policies.extract_structured_policy_analysis", _analyze)

    response = client.post(
        "/api/policies/analyze",
        json={"domain": "example.com", "policy_url": "https://example.com/privacy"},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["structuredAnalysis"]["other"]["retentionPeriodClarity"]["value"] == "unclear"
