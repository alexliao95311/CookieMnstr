"""Extract policy links, consent banners, and trackers from page HTML."""

from __future__ import annotations

import re
from dataclasses import dataclass
from datetime import datetime, timezone
from urllib.parse import urljoin, urlparse

from selectolax.parser import HTMLParser

from app.data.cookie_patterns import classify_cookie_name
from app.data.tracker_signatures import TRACKER_SIGNATURES, match_tracker_signature
from app.schemas.scan import ConsentBannerIn, ConsentBannerSignalIn, CookieSummaryIn, DetectedTrackerIn, PolicyCandidateIn

POLICY_RULES: tuple[tuple[str, re.Pattern[str], re.Pattern[str]], ...] = (
    ("privacy_policy", re.compile(r"privacy policy", re.I), re.compile(r"privacy-?policy", re.I)),
    ("cookie_policy", re.compile(r"cookie policy", re.I), re.compile(r"cookie-?policy", re.I)),
    ("do_not_sell", re.compile(r"do not sell|your privacy choices", re.I), re.compile(r"do-?not-?sell|privacy-?choices", re.I)),
    ("terms", re.compile(r"terms of service|terms & conditions|terms and conditions", re.I), re.compile(r"terms", re.I)),
    ("legal", re.compile(r"legal", re.I), re.compile(r"legal", re.I)),
    ("privacy_policy", re.compile(r"privacy", re.I), re.compile(r"privacy", re.I)),
)

BANNER_KEYWORDS = re.compile(r"cookie|consent|accept all|reject all|manage preferences|save choices", re.I)
ACCEPT_KEYWORDS = re.compile(r"accept all|accept cookies|i agree|allow all", re.I)
REJECT_KEYWORDS = re.compile(r"reject all|decline|reject cookies|necessary only", re.I)
MANAGE_KEYWORDS = re.compile(r"manage preferences|customi[sz]e|cookie settings", re.I)
TRACKED_SELECTOR = "script[src], iframe[src], img[src], link[href]"


@dataclass
class CookieObservation:
    name: str
    domain: str | None
    secure: bool
    expires: float | None
    host_only: bool


@dataclass
class PageScanArtifacts:
    trackers: list[DetectedTrackerIn]
    cookie_summary: CookieSummaryIn
    consent_banner: ConsentBannerIn
    policy_best: PolicyCandidateIn | None
    script_srcs: list[str]
    iframe_srcs: list[str]
    cookie_names: list[str]


def _same_origin(page_url: str, href: str) -> bool:
    try:
        return urlparse(urljoin(page_url, href)).netloc == urlparse(page_url).netloc
    except ValueError:
        return False


def _in_footer(node) -> bool:
    current = node
    while current is not None:
        if current.tag == "footer":
            return True
        current = current.parent
    return False


def discover_policy_links(html: str, page_url: str) -> PolicyCandidateIn | None:
    tree = HTMLParser(html)
    best: PolicyCandidateIn | None = None
    for node in tree.css("a[href]"):
        text = (node.text() or "").strip()
        href = node.attributes.get("href", "").strip()
        if not text or not href:
            continue
        for _, text_pattern, url_pattern in POLICY_RULES:
            exact_text = bool(re.fullmatch(text_pattern.pattern, text, text_pattern.flags))
            loose_text = bool(text_pattern.search(text))
            url_match = bool(url_pattern.search(href))
            if not exact_text and not loose_text and not url_match:
                continue
            score = 0
            if exact_text:
                score += 50
            elif loose_text:
                score += 25
            if url_match:
                score += 40
            if _same_origin(page_url, href):
                score += 10
            if _in_footer(node):
                score += 10
            candidate = PolicyCandidateIn(url=urljoin(page_url, href), score=score)
            if best is None or candidate.score > best.score:
                best = candidate
            break
    return best


def detect_consent_banner(html: str) -> ConsentBannerIn:
    tree = HTMLParser(html)
    banner_node = None
    for node in tree.css("div, section, aside, dialog"):
        text = (node.text(separator=" ") or "").strip()
        if not text or len(text) > 4000:
            continue
        if not BANNER_KEYWORDS.search(text):
            continue
        banner_node = node
        break
    if banner_node is None:
        return ConsentBannerIn(detected=False, signals=[])

    signals: list[ConsentBannerSignalIn] = []
    buttons = banner_node.css("button, a[role='button'], [role='button']")
    accept_button = next((button for button in buttons if ACCEPT_KEYWORDS.search(button.text() or "")), None)
    reject_button = next((button for button in buttons if REJECT_KEYWORDS.search(button.text() or "")), None)
    manage_button = next((button for button in buttons if MANAGE_KEYWORDS.search(button.text() or "")), None)

    if accept_button is not None and reject_button is None:
        signals.append(
            ConsentBannerSignalIn(
                id="no_visible_reject",
                description="An accept button was found without a visible reject button",
                severity="high",
            )
        )
    if accept_button is not None and reject_button is None and manage_button is not None:
        signals.append(
            ConsentBannerSignalIn(
                id="reject_requires_more_steps",
                description="Rejecting requires navigating into a preferences panel while accepting is one click",
                severity="medium",
            )
        )
    if banner_node.css("input[type='checkbox']:checked"):
        signals.append(
            ConsentBannerSignalIn(
                id="preselected_nonessential",
                description="Nonessential categories appear preselected in the consent banner",
                severity="high",
            )
        )
    if "blocks-page-access" in (banner_node.attributes.get("class") or ""):
        signals.append(
            ConsentBannerSignalIn(
                id="blocks_page_access",
                description="The consent banner appears to block access to the page content",
                severity="high",
            )
        )
    return ConsentBannerIn(detected=True, signals=signals)


def detect_trackers_from_urls(urls: list[str]) -> list[DetectedTrackerIn]:
    found: dict[str, DetectedTrackerIn] = {}
    for url in urls:
        signature = match_tracker_signature(url)
        if signature is None:
            continue
        found[signature.id] = DetectedTrackerIn(id=signature.id, name=signature.name, category=signature.category)  # type: ignore[arg-type]
    return list(found.values())


def summarize_cookies(cookies: list[CookieObservation], page_url: str) -> CookieSummaryIn:
    page_host = urlparse(page_url).hostname or ""
    by_category = {
        "essential": 0,
        "preferences": 0,
        "analytics": 0,
        "advertising": 0,
        "unknown": 0,
    }
    third_party_count = 0
    persistent_over_one_year_count = 0
    insecure_count = 0
    now = datetime.now(timezone.utc).timestamp()

    for cookie in cookies:
        category = classify_cookie_name(cookie.name)
        by_category[category] += 1
        cookie_host = (cookie.domain or page_host).lstrip(".")
        if cookie_host and page_host and cookie_host != page_host and not page_host.endswith(cookie_host):
            third_party_count += 1
        if cookie.expires is not None and cookie.expires - now > 365 * 24 * 60 * 60:
            persistent_over_one_year_count += 1
        if not cookie.secure and page_url.startswith("https://"):
            insecure_count += 1

    return CookieSummaryIn(
        total=len(cookies),
        by_category=by_category,  # type: ignore[arg-type]
        third_party_count=third_party_count,
        persistent_over_one_year_count=persistent_over_one_year_count,
        insecure_count=insecure_count,
    )


def analyze_page_content(
    *,
    html: str,
    page_url: str,
    cookies: list[CookieObservation],
    script_srcs: list[str] | None = None,
    iframe_srcs: list[str] | None = None,
) -> PageScanArtifacts:
    tree = HTMLParser(html)
    script_srcs = script_srcs or [node.attributes.get("src", "") for node in tree.css("script[src]") if node.attributes.get("src")]
    iframe_srcs = iframe_srcs or [node.attributes.get("src", "") for node in tree.css("iframe[src]") if node.attributes.get("src")]
    resource_urls = script_srcs + iframe_srcs
    resource_urls += [
        node.attributes.get("src") or node.attributes.get("href", "")
        for node in tree.css(TRACKED_SELECTOR)
        if node.attributes.get("src") or node.attributes.get("href")
    ]
    return PageScanArtifacts(
        trackers=detect_trackers_from_urls(resource_urls),
        cookie_summary=summarize_cookies(cookies, page_url),
        consent_banner=detect_consent_banner(html),
        policy_best=discover_policy_links(html, page_url),
        script_srcs=script_srcs,
        iframe_srcs=iframe_srcs,
        cookie_names=[cookie.name for cookie in cookies],
    )
