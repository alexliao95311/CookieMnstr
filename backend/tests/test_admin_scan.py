import pytest

from tests.support.fixture_server import serve_all_fixtures

pytestmark = pytest.mark.asyncio


async def test_admin_scan_requires_key(client):
    response = client.post("/api/admin/scan/clean-demo.com")
    assert response.status_code == 403


async def test_admin_scan_persists_fixture_scan(client, monkeypatch):
    pytest.importorskip("playwright")
    try:
        from playwright.async_api import async_playwright

        async with async_playwright() as playwright:
            browser = await playwright.chromium.launch(headless=True)
            await browser.close()
    except Exception as exc:
        pytest.skip(f"Playwright Chromium is not available: {exc}")

    monkeypatch.setenv("ADMIN_SCAN_KEY", "test-admin-key")
    from app.config import get_settings

    get_settings.cache_clear()

    with serve_all_fixtures() as base_url:
        monkeypatch.setenv("FIXTURE_SCAN_BASE_URL", base_url)
        get_settings.cache_clear()
        response = client.post(
            "/api/admin/scan/clean-demo.com",
            headers={"X-Admin-Key": "test-admin-key"},
        )

    assert response.status_code == 200
    body = response.json()
    assert body["source"] == "automated"
    assert body["score"] >= 70


async def test_admin_scan_rejects_real_company_domain(client, monkeypatch):
    monkeypatch.setenv("ADMIN_SCAN_KEY", "test-admin-key")
    from app.config import get_settings

    get_settings.cache_clear()
    response = client.post(
        "/api/admin/scan/google.com",
        headers={"X-Admin-Key": "test-admin-key"},
    )
    assert response.status_code == 400
