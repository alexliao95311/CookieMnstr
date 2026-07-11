import pytest

from tests.support.fixture_server import serve_fixture_site

pytestmark = pytest.mark.asyncio


async def test_public_scan_endpoint_scans_live_site(client, monkeypatch):
    pytest.importorskip("playwright")
    try:
        from playwright.async_api import async_playwright

        async with async_playwright() as playwright:
            browser = await playwright.chromium.launch(headless=True)
            await browser.close()
    except Exception as exc:
        pytest.skip(f"Playwright Chromium is not available: {exc}")

    with serve_fixture_site("clean-site") as target_url:
        async def fake_public_scan(domain: str, **kwargs):
            from app.services.automated_scanner import run_automated_scan
            from app.seed.constants import AUTOMATED_SCAN_ALLOWLIST

            return await run_automated_scan(
                domain,
                allowlist=AUTOMATED_SCAN_ALLOWLIST | {domain},
                target_url=target_url,
            )

        monkeypatch.setattr("app.routes.websites.run_public_website_scan", fake_public_scan)
        response = client.post("/api/websites/live-example.com/scan")

    assert response.status_code == 200
    body = response.json()
    assert body["domain"] == "live-example.com"
    assert body["score"] >= 0
    assert body["scanContext"]["source"] == "automated"


async def test_public_scan_rejects_invalid_domain(client):
    response = client.post("/api/websites/not%20valid/scan")
    assert response.status_code == 422
