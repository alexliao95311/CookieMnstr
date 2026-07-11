from datetime import datetime
from typing import Any

from app.schemas.scan import ScanCreate
from app.utils.domain import InvalidDomainError, validate_domain


def _get_str(data: dict[str, Any], *keys: str, default: str = "") -> str:
    for key in keys:
        value = data.get(key)
        if value is not None:
            return str(value)
    return default


def _get_int(data: dict[str, Any], *keys: str, default: int = 0) -> int:
    for key in keys:
        value = data.get(key)
        if value is not None:
            return int(value)
    return default


def _category_from_rule(rule_id: str) -> str:
    prefix = rule_id.split("_", 1)[0].lower()
    mapping = {
        "TRACKER": "trackers",
        "COOKIE": "cookies",
        "CONSENT": "consent_banner",
        "TRANSPARENCY": "transparency",
        "GAP": "transparency",
        "SECURITY": "security",
    }
    return mapping.get(prefix, "other")


def _cookie_summary_from_extension(cookie_scan: dict[str, Any]) -> dict[str, Any]:
    counts = cookie_scan.get("counts", {})
    by_category = counts.get("byCategory") or counts.get("by_category") or {}
    cookies = cookie_scan.get("cookies", [])
    third_party_count = sum(1 for cookie in cookies if cookie.get("hostOnly") is False)
    insecure_count = counts.get("total", 0) - counts.get("secureCount", counts.get("secure_count", 0))

    return {
        "total": _get_int(counts, "total"),
        "by_category": {
            "essential": _get_int(by_category, "essential"),
            "preferences": _get_int(by_category, "preferences"),
            "analytics": _get_int(by_category, "analytics"),
            "advertising": _get_int(by_category, "advertising"),
            "unknown": _get_int(by_category, "unknown"),
        },
        "third_party_count": third_party_count,
        "persistent_over_one_year_count": _get_int(counts, "overOneYearCount", "over_one_year_count"),
        "insecure_count": max(0, insecure_count),
    }


def _normalize_trackers(trackers: list[dict[str, Any]]) -> list[dict[str, Any]]:
    normalized: list[dict[str, Any]] = []
    for tracker in trackers:
        normalized.append(
            {
                "id": _get_str(tracker, "id"),
                # The extension's current DetectedTracker shape uses "provider",
                # not "name" — "name" is kept as a fallback for older payloads.
                "name": _get_str(tracker, "provider", "name"),
                "category": _get_str(tracker, "category", default="other"),
            }
        )
    return normalized


def _normalize_consent_banner(banner: dict[str, Any]) -> dict[str, Any]:
    # The extension's current ConsentBannerFinding shape is
    # {detected, actions, warnings: {type, severity, explanation, evidence, confidence}};
    # "signals": {id, description, severity} is kept as a fallback for older payloads.
    signals = banner.get("warnings") or banner.get("signals") or []
    return {
        "detected": bool(banner.get("detected")),
        "signals": [
            {
                "id": _get_str(signal, "type", "id"),
                "description": _get_str(signal, "explanation", "description"),
                "severity": _get_str(signal, "severity", default="medium"),
            }
            for signal in signals
        ],
    }


def _normalize_policy_best(policy: dict[str, Any] | None) -> dict[str, Any] | None:
    if not policy:
        return None
    # The extension's current DiscoveredPolicy shape groups candidates by kind
    # (privacyPolicy/terms/cookiePolicy/privacyChoices), each {best, candidates}.
    # Prefer the privacy policy group; fall back to a flat {best: {...}} or a
    # bare {url, score} shape for older payloads.
    if "privacyPolicy" in policy:
        best = (policy.get("privacyPolicy") or {}).get("best")
    elif "best" in policy:
        best = policy.get("best")
    else:
        best = policy
    if not best or not best.get("url"):
        return None
    return {
        "url": _get_str(best, "url"),
        "score": _get_int(best, "score"),
    }


def _normalize_deductions(deductions: list[dict[str, Any]]) -> list[dict[str, Any]]:
    normalized: list[dict[str, Any]] = []
    for deduction in deductions:
        rule_id = _get_str(deduction, "rule_id", "ruleId")
        confidence = _get_str(deduction, "confidence", default="medium")
        explanation = _get_str(deduction, "explanation", "description", "title")
        evidence_text = _get_str(deduction, "evidence")
        points = _get_int(deduction, "points_deducted", "points")
        normalized.append(
            {
                "rule_id": rule_id,
                "category": _get_str(deduction, "category", default=_category_from_rule(rule_id)),
                "severity": _get_str(deduction, "severity", default=confidence),
                "title": _get_str(deduction, "title", default=explanation),
                "description": _get_str(deduction, "description", "explanation", default=explanation),
                "evidence": deduction.get("evidence")
                if isinstance(deduction.get("evidence"), dict)
                else {"summary": evidence_text},
                "points_deducted": points,
                "confidence": confidence,
            }
        )
    return normalized


def normalize_scan_payload(raw_body: dict[str, Any]) -> ScanCreate:
    if "cookie_summary" in raw_body:
        normalized = raw_body
    else:
        score_block = raw_body.get("score", {})
        normalized = {
            "domain": raw_body.get("domain"),
            "scanned_at": raw_body.get("scanned_at") or raw_body.get("scannedAt"),
            "extension_version": raw_body.get("extension_version") or raw_body.get("extensionVersion"),
            "cookie_summary": raw_body.get("cookie_summary")
            or _cookie_summary_from_extension(raw_body.get("cookieScan", {})),
            "trackers": _normalize_trackers(raw_body.get("trackers", [])),
            "consent_banner": _normalize_consent_banner(
                raw_body.get("consent_banner") or raw_body.get("consentBanner") or {}
            ),
            "policy_best": _normalize_policy_best(raw_body.get("policy_best") or raw_body.get("policy")),
            "final_score": raw_body.get("final_score", score_block.get("finalScore")),
            "grade": raw_body.get("grade", score_block.get("grade")),
            "deductions": _normalize_deductions(
                raw_body.get("deductions") or score_block.get("deductions", [])
            ),
        }

    try:
        domain = validate_domain(str(normalized["domain"]))
    except InvalidDomainError as exc:
        raise ValueError(str(exc)) from exc

    normalized["domain"] = domain
    return ScanCreate.model_validate(normalized)


def build_raw_summary(scan_in: ScanCreate) -> dict[str, Any]:
    return {
        "domain": scan_in.domain,
        "scanned_at": scan_in.scanned_at.isoformat(),
        "extension_version": scan_in.extension_version,
        "cookie_summary": scan_in.cookie_summary.model_dump(),
        "trackers": [tracker.model_dump() for tracker in scan_in.trackers],
        "consent_banner": scan_in.consent_banner.model_dump(),
        "policy_best": scan_in.policy_best.model_dump() if scan_in.policy_best else None,
        "score": scan_in.final_score,
        "grade": scan_in.grade,
    }
