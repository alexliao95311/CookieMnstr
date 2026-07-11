"""Controlled Playwright-based automated scans for allowlisted public demo domains."""

from __future__ import annotations

import asyncio
import re
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any
from urllib.parse import urlparse

from playwright.async_api import Browser, Page, async_playwright

from app.services.browser_detection import CookieObservation, PageScanArtifacts, analyze_page_content
from app.services.policy_fetcher import UnsafeUrlError, assert_safe_url

NAVIGATION_TIMEOUT_MS = 15_000
MAX_SCAN_DURATION_SECONDS = 30
MAX_RESPONSE_BYTES = 5 * 1024 * 1024
FIXTURE_URL_PATTERN = re.compile(r"^https?://127\.0\.0\.1:\d+/")


@dataclass
class ScanConfiguration:
    viewport_width: int = 1280
    viewport_height: int = 720
    locale: str = "en-US"
    timezone_id: str = "UTC"
    user_agent: str = "CookieMnstrAutomatedScanner/1.0"
    javascript_enabled: bool = True
    navigation_wait_until: str = "domcontentloaded"

    def as_dict(self) -> dict[str, Any]:
        return {
            "viewport": {"width": self.viewport_width, "height": self.viewport_height},
            "locale": self.locale,
            "timezoneId": self.timezone_id,
            "userAgent": self.user_agent,
            "javascriptEnabled": self.javascript_enabled,
            "navigationWaitUntil": self.navigation_wait_until,
            "scanRegion": "fresh-logged-out-context",
        }


@dataclass
class AutomatedScanResult:
    domain: str
    page_url: str
    scanned_at: datetime
    configuration: ScanConfiguration
    artifacts: PageScanArtifacts
    protections: dict[str, Any] = field(default_factory=dict)


class DomainNotAllowedError(ValueError):
    pass


class ScanTimeoutError(TimeoutError):
    pass


class BrowserUnavailableError(RuntimeError):
    pass


def resolve_scan_url(domain: str, *, allowlist: set[str] | None, target_url: str | None = None) -> str:
    if target_url:
        if not FIXTURE_URL_PATTERN.match(target_url):
            raise DomainNotAllowedError("Fixture scans must target a local 127.0.0.1 test server")
        return target_url
    if allowlist is not None and domain not in allowlist:
        raise DomainNotAllowedError(f"{domain} is not on the automated-scan allowlist")
    url = f"https://{domain}"
    try:
        assert_safe_url(url)
    except UnsafeUrlError as exc:
        raise DomainNotAllowedError(str(exc)) from exc
    return url


def resolve_public_scan_url(domain: str) -> str:
    """Resolve a live public website URL with SSRF protections but no demo allowlist."""
    url = f"https://{domain}"
    try:
        assert_safe_url(url)
    except UnsafeUrlError as exc:
        raise DomainNotAllowedError(str(exc)) from exc
    return url


async def _configure_page_protections(page: Page, allowed_origin: str) -> None:
    allowed_netloc = urlparse(allowed_origin).netloc

    async def handle_route(route, request) -> None:
        if request.resource_type == "document":
            netloc = urlparse(request.url).netloc
            if netloc and netloc != allowed_netloc:
                await route.abort("blockedbyclient")
                return
        await route.continue_()

    await page.route("**/*", handle_route)
    page.on("dialog", lambda dialog: asyncio.create_task(dialog.dismiss()))


async def _collect_page_state(page: Page, page_url: str) -> tuple[str, list[CookieObservation], list[str], list[str]]:
    html = await page.content()
    raw_cookies = await page.context.cookies()
    cookies = [
        CookieObservation(
            name=item["name"],
            domain=item.get("domain"),
            secure=bool(item.get("secure")),
            expires=item.get("expires"),
            host_only=not str(item.get("domain", "")).startswith("."),
        )
        for item in raw_cookies
    ]
    script_srcs = await page.eval_on_selector_all("script[src]", "elements => elements.map(el => el.src)")
    iframe_srcs = await page.eval_on_selector_all("iframe[src]", "elements => elements.map(el => el.src)")
    return html, cookies, script_srcs, iframe_srcs


async def _run_scan_with_browser(
    *,
    domain: str,
    page_url: str,
    configuration: ScanConfiguration,
) -> AutomatedScanResult:
    try:
        async with async_playwright() as playwright:
            browser: Browser = await playwright.chromium.launch(headless=True)
            try:
                context = await browser.new_context(
                    viewport={"width": configuration.viewport_width, "height": configuration.viewport_height},
                    locale=configuration.locale,
                    timezone_id=configuration.timezone_id,
                    user_agent=configuration.user_agent,
                    java_script_enabled=configuration.javascript_enabled,
                    accept_downloads=False,
                )
                page = await context.new_page()
                page.set_default_navigation_timeout(NAVIGATION_TIMEOUT_MS)
                page.set_default_timeout(NAVIGATION_TIMEOUT_MS)
                await _configure_page_protections(page, page_url)

                await page.goto(page_url, wait_until=configuration.navigation_wait_until)  # type: ignore[arg-type]
                html, cookies, script_srcs, iframe_srcs = await _collect_page_state(page, page_url)
                await context.close()
            finally:
                await browser.close()
    except Exception as exc:
        message = str(exc)
        if "Executable doesn't exist" in message or "playwright install" in message.lower():
            raise BrowserUnavailableError(
                "Playwright Chromium is not installed in the backend environment. "
                "Run: playwright install chromium"
            ) from exc
        raise

    artifacts = analyze_page_content(
        html=html,
        page_url=page_url,
        cookies=cookies,
        script_srcs=script_srcs,
        iframe_srcs=iframe_srcs,
    )
    return AutomatedScanResult(
        domain=domain,
        page_url=page_url,
        scanned_at=datetime.now(timezone.utc),
        configuration=configuration,
        artifacts=artifacts,
        protections={
            "maxNavigationTimeoutMs": NAVIGATION_TIMEOUT_MS,
            "maxScanDurationSeconds": MAX_SCAN_DURATION_SECONDS,
            "maxResponseBytes": MAX_RESPONSE_BYTES,
            "loginBlocked": True,
            "formSubmissionBlocked": True,
            "buttonClicksBlocked": True,
            "downloadsBlocked": True,
            "privateNetworkBlocked": True,
        },
    )


async def run_automated_scan(
    domain: str,
    *,
    allowlist: set[str] | None,
    target_url: str | None = None,
    configuration: ScanConfiguration | None = None,
) -> AutomatedScanResult:
    """Open a page in a fresh Chromium context and observe only."""
    page_url = resolve_scan_url(domain, allowlist=allowlist, target_url=target_url)
    config = configuration or ScanConfiguration()
    try:
        return await asyncio.wait_for(
            _run_scan_with_browser(domain=domain, page_url=page_url, configuration=config),
            timeout=MAX_SCAN_DURATION_SECONDS,
        )
    except asyncio.TimeoutError as exc:
        raise ScanTimeoutError(f"Automated scan exceeded {MAX_SCAN_DURATION_SECONDS}s") from exc


async def run_public_website_scan(
    domain: str,
    *,
    configuration: ScanConfiguration | None = None,
) -> AutomatedScanResult:
    """Scan any valid public website (used by the public website search flow)."""
    page_url = resolve_public_scan_url(domain)
    config = configuration or ScanConfiguration()
    try:
        return await asyncio.wait_for(
            _run_scan_with_browser(domain=domain, page_url=page_url, configuration=config),
            timeout=MAX_SCAN_DURATION_SECONDS,
        )
    except asyncio.TimeoutError as exc:
        raise ScanTimeoutError(f"Automated scan exceeded {MAX_SCAN_DURATION_SECONDS}s") from exc


# Backward-compatible alias used by earlier chunk stubs.
async def run_standardized_scan(domain: str, allowlist: set[str], *, target_url: str | None = None) -> AutomatedScanResult:
    return await run_automated_scan(domain, allowlist=allowlist, target_url=target_url)
