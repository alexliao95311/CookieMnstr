from dataclasses import dataclass
from urllib.parse import urlparse


@dataclass(frozen=True)
class TrackerSignature:
    id: str
    name: str
    category: str
    match_hosts: tuple[str, ...]


TRACKER_SIGNATURES: tuple[TrackerSignature, ...] = (
    TrackerSignature("google-analytics", "Google Analytics", "analytics", ("google-analytics.com", "analytics.google.com")),
    TrackerSignature("google-tag-manager", "Google Tag Manager", "analytics", ("googletagmanager.com",)),
    TrackerSignature("meta-pixel", "Meta Pixel", "advertising", ("connect.facebook.net",)),
    TrackerSignature("google-ads", "Google Ads", "advertising", ("googleadservices.com", "googlesyndication.com", "doubleclick.net")),
    TrackerSignature("tiktok-pixel", "TikTok Pixel", "advertising", ("analytics.tiktok.com",)),
    TrackerSignature("microsoft-ads", "Microsoft Advertising (Bing Ads)", "advertising", ("bat.bing.com",)),
    TrackerSignature("hotjar", "Hotjar", "session_recording", ("hotjar.com", "static.hotjar.com")),
    TrackerSignature("microsoft-clarity", "Microsoft Clarity", "session_recording", ("clarity.ms",)),
    TrackerSignature("fullstory", "FullStory", "session_recording", ("fullstory.com",)),
    TrackerSignature("segment", "Segment", "analytics", ("cdn.segment.com",)),
    TrackerSignature("amplitude", "Amplitude", "analytics", ("cdn.amplitude.com", "api.amplitude.com")),
    TrackerSignature("linkedin-insight", "LinkedIn Insight Tag", "advertising", ("snap.licdn.com", "px.ads.linkedin.com")),
    TrackerSignature("twitter-pixel", "X (Twitter) Pixel", "advertising", ("static.ads-twitter.com", "analytics.twitter.com")),
)


def match_tracker_signature(url: str) -> TrackerSignature | None:
    try:
        host = urlparse(url).hostname or ""
    except ValueError:
        return None
    host = host.lower()
    for signature in TRACKER_SIGNATURES:
        for match_host in signature.match_hosts:
            if host == match_host or host.endswith(f".{match_host}"):
                return signature
    return None
