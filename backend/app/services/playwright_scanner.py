from dataclasses import dataclass

from playwright.async_api import async_playwright

from app.services.policy_fetcher import UnsafeUrlError, assert_safe_url

NAVIGATION_TIMEOUT_MS = 15_000
MAX_RESPONSE_BYTES = 5 * 1024 * 1024


@dataclass
class PlaywrightScanResult:
    domain: str
    script_srcs: list[str]
    iframe_srcs: list[str]
    cookie_names: list[str]


class DomainNotAllowedError(ValueError):
    pass


async def run_standardized_scan(domain: str, allowlist: set[str]) -> PlaywrightScanResult:
    """Launches a fresh, logged-out Chromium context to inspect a single
    allowlisted public domain. Never logs in, submits forms, downloads
    files, or clicks consent buttons — it only observes the initial page
    load."""
    if domain not in allowlist:
        raise DomainNotAllowedError(f"{domain} is not on the automated-scan allowlist")

    url = f"https://{domain}"
    try:
        assert_safe_url(url)
    except UnsafeUrlError as exc:
        raise DomainNotAllowedError(str(exc)) from exc

    script_srcs: list[str] = []
    iframe_srcs: list[str] = []

    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(headless=True)
        try:
            context = await browser.new_context(java_script_enabled=True)
            page = await context.new_page()
            page.set_default_navigation_timeout(NAVIGATION_TIMEOUT_MS)

            await page.goto(url, wait_until="domcontentloaded")

            script_srcs = await page.eval_on_selector_all(
                "script[src]", "elements => elements.map(el => el.src)"
            )
            iframe_srcs = await page.eval_on_selector_all(
                "iframe[src]", "elements => elements.map(el => el.src)"
            )
            cookies = await context.cookies()
        finally:
            await browser.close()

    return PlaywrightScanResult(
        domain=domain,
        script_srcs=script_srcs,
        iframe_srcs=iframe_srcs,
        cookie_names=[cookie["name"] for cookie in cookies],
    )
