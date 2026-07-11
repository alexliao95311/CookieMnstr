import json
import logging
from typing import Any

import httpx
from pydantic import ValidationError

from app.config import get_settings
from app.schemas.structured_policy import StructuredPolicyAnalysis

logger = logging.getLogger(__name__)

OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions"
MAX_POLICY_CHARS = 20000
MAX_EVIDENCE_CHARS = 300
MAX_RETRIES = 1

SYSTEM_PROMPT = """You extract structured privacy-policy disclosures from raw policy text only.

Rules:
- Respond with a single JSON object and no other text, markdown, or explanation.
- Do not compute or output any privacy score, grade, or risk rating.
- Base every field only on explicit policy language. Do not infer beyond the text.
- Use not_mentioned when a topic is absent from the policy.
- Use unclear when the policy is ambiguous or contradictory.
- Use true when the policy clearly states the practice occurs or is collected/shared/allowed.
- Use false when the policy clearly states the practice does not occur or is not collected/shared.
- Treat ambiguity conservatively: prefer unclear over true when uncertain.
- evidence must be a short verbatim excerpt from the policy (max 300 characters).
- confidence must be low, medium, or high based on how explicit the excerpt is.

Required JSON shape:
{
  "data_collected": {
    "account_information": {"value": "...", "evidence": "...", "confidence": "..."},
    "payment_information": {"value": "...", "evidence": "...", "confidence": "..."},
    "precise_location": {"value": "...", "evidence": "...", "confidence": "..."},
    "approximate_location": {"value": "...", "evidence": "...", "confidence": "..."},
    "contacts": {"value": "...", "evidence": "...", "confidence": "..."},
    "browsing_activity": {"value": "...", "evidence": "...", "confidence": "..."},
    "device_identifiers": {"value": "...", "evidence": "...", "confidence": "..."},
    "biometric_information": {"value": "...", "evidence": "...", "confidence": "..."},
    "user_content": {"value": "...", "evidence": "...", "confidence": "..."}
  },
  "data_usage": {
    "service_operation": {"value": "...", "evidence": "...", "confidence": "..."},
    "personalization": {"value": "...", "evidence": "...", "confidence": "..."},
    "analytics": {"value": "...", "evidence": "...", "confidence": "..."},
    "advertising": {"value": "...", "evidence": "...", "confidence": "..."},
    "fraud_prevention": {"value": "...", "evidence": "...", "confidence": "..."},
    "ai_or_model_training": {"value": "...", "evidence": "...", "confidence": "..."}
  },
  "data_sharing": {
    "service_providers": {"value": "...", "evidence": "...", "confidence": "..."},
    "advertisers": {"value": "...", "evidence": "...", "confidence": "..."},
    "affiliates": {"value": "...", "evidence": "...", "confidence": "..."},
    "government_or_legal_requests": {"value": "...", "evidence": "...", "confidence": "..."},
    "sale_of_data": {"value": "...", "evidence": "...", "confidence": "..."}
  },
  "user_rights": {
    "access": {"value": "...", "evidence": "...", "confidence": "..."},
    "correction": {"value": "...", "evidence": "...", "confidence": "..."},
    "deletion": {"value": "...", "evidence": "...", "confidence": "..."},
    "portability": {"value": "...", "evidence": "...", "confidence": "..."},
    "opt_out_of_sale_or_sharing": {"value": "...", "evidence": "...", "confidence": "..."}
  },
  "other": {
    "retention_period_clarity": {"value": "...", "evidence": "...", "confidence": "..."},
    "children_or_minors": {"value": "...", "evidence": "...", "confidence": "..."},
    "international_transfers": {"value": "...", "evidence": "...", "confidence": "..."},
    "policy_change_notice": {"value": "...", "evidence": "...", "confidence": "..."}
  }
}

Each value must be the string true, false, unclear, or not_mentioned (never JSON booleans)."""


class OpenRouterError(RuntimeError):
    pass


_analysis_cache: dict[str, StructuredPolicyAnalysis] = {}


def _normalize_field_value(raw: Any) -> str:
    if isinstance(raw, bool):
        return "true" if raw else "false"
    if isinstance(raw, str):
        normalized = raw.strip().lower().replace("-", "_").replace(" ", "_")
        aliases = {
            "notmentioned": "not_mentioned",
            "not_mentioned": "not_mentioned",
            "true": "true",
            "false": "false",
            "unclear": "unclear",
        }
        return aliases.get(normalized, normalized)
    return str(raw)


def _normalize_confidence(raw: Any) -> str:
    if isinstance(raw, str):
        normalized = raw.strip().lower()
        if normalized in {"low", "medium", "high"}:
            return normalized
    return "low"


def _normalize_claim(claim: Any) -> dict[str, Any]:
    if not isinstance(claim, dict):
        raise ValidationError.from_exception_data("PolicyFieldClaim", [])
    return {
        "value": _normalize_field_value(claim.get("value")),
        "evidence": str(claim.get("evidence", ""))[:MAX_EVIDENCE_CHARS],
        "confidence": _normalize_confidence(claim.get("confidence")),
    }


def normalize_model_output(data: Any) -> dict[str, Any]:
    if not isinstance(data, dict):
        raise ValidationError.from_exception_data("StructuredPolicyAnalysis", [])
    return {key: _normalize_section(value) for key, value in data.items()}


def _normalize_section(section: Any) -> dict[str, Any]:
    if not isinstance(section, dict):
        raise ValidationError.from_exception_data("PolicySection", [])
    return {key: _normalize_claim(claim) for key, claim in section.items()}


def get_cached_analysis(content_hash: str) -> StructuredPolicyAnalysis | None:
    return _analysis_cache.get(content_hash)


def cache_analysis(content_hash: str, analysis: StructuredPolicyAnalysis) -> None:
    _analysis_cache[content_hash] = analysis


def clear_analysis_cache() -> None:
    _analysis_cache.clear()


def _log_usage(payload: dict[str, Any], *, cached: bool) -> None:
    usage = payload.get("usage", {})
    cost = payload.get("cost") or usage.get("cost")
    logger.info(
        "OpenRouter policy analysis model=%s prompt_tokens=%s completion_tokens=%s cost=%s cached=%s",
        payload.get("model", "unknown"),
        usage.get("prompt_tokens"),
        usage.get("completion_tokens"),
        cost,
        cached,
    )


def _parse_model_output(content: str) -> StructuredPolicyAnalysis:
    claims_json = json.loads(content)
    normalized = normalize_model_output(claims_json)
    return StructuredPolicyAnalysis.model_validate(normalized)


async def _request_analysis(client: httpx.AsyncClient, policy_text: str, settings: Any) -> dict[str, Any]:
    truncated_text = policy_text[:MAX_POLICY_CHARS]
    response = await client.post(
        OPENROUTER_URL,
        headers={
            "Authorization": f"Bearer {settings.openrouter_api_key}",
            "Content-Type": "application/json",
        },
        json={
            "model": settings.openrouter_model,
            "response_format": {"type": "json_object"},
            "messages": [
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": truncated_text},
            ],
        },
    )
    response.raise_for_status()
    return response.json()


async def extract_structured_policy_analysis(
    policy_text: str,
    *,
    content_hash: str | None = None,
) -> StructuredPolicyAnalysis:
    """Sends policy text to OpenRouter and validates the structured response.
    OpenRouter only extracts claims — it never computes a privacy score."""
    if content_hash:
        cached = get_cached_analysis(content_hash)
        if cached is not None:
            _log_usage({"model": "cache", "usage": {}}, cached=True)
            return cached

    settings = get_settings()
    if not settings.openrouter_api_key:
        raise OpenRouterError("OPENROUTER_API_KEY is not configured")

    last_error: Exception | None = None

    async with httpx.AsyncClient(timeout=30.0) as client:
        for attempt in range(MAX_RETRIES + 1):
            try:
                payload = await _request_analysis(client, policy_text, settings)
                content = payload["choices"][0]["message"]["content"]
                analysis = _parse_model_output(content)
                _log_usage(payload, cached=False)
                if content_hash:
                    cache_analysis(content_hash, analysis)
                return analysis
            except (KeyError, IndexError, json.JSONDecodeError, ValidationError, httpx.HTTPError) as exc:
                last_error = exc
                if attempt >= MAX_RETRIES:
                    break

    raise OpenRouterError(f"OpenRouter returned an unparseable response: {last_error}") from last_error


# Backward-compatible alias used by older imports.
async def extract_policy_claims(policy_text: str) -> StructuredPolicyAnalysis:
    return await extract_structured_policy_analysis(policy_text)


MAX_COOKIE_NAME_CHARS = 200
MAX_COOKIE_PURPOSE_CHARS = 60

COOKIE_SYSTEM_PROMPT = """You label what a browser cookie is likely used for, based only on its
name (and optionally the domain that set it) — never its value, which you are not given.

Rules:
- Respond with a single JSON object and no other text, markdown, or explanation.
- The JSON shape is exactly: {"purpose": "..."}
- purpose must be a short label, not a sentence: 2-6 words, lowercase, no ending period.
- Do not start with "likely", "appears to", "used for", "used to", or any other lead-in — just
  the words describing the purpose. Example: "language preference" not "used to store language
  preference" or "Likely used to manage language preferences."
- Use plain, everyday words a non-technical person would understand. Avoid jargon like
  "localization", "session persistence", "authentication token" — prefer "remembers your
  language", "keeps you logged in", "login info" instead.
- If you cannot tell anything from the name, respond with: unknown purpose
- Do not name a specific company or product unless it is unambiguous from the cookie name itself."""

_cookie_purpose_cache: dict[str, str] = {}


def get_cached_cookie_purpose(name: str) -> str | None:
    return _cookie_purpose_cache.get(name.lower())


def cache_cookie_purpose(name: str, purpose: str) -> None:
    _cookie_purpose_cache[name.lower()] = purpose


def clear_cookie_purpose_cache() -> None:
    _cookie_purpose_cache.clear()


async def explain_cookie_purpose(name: str, domain: str | None = None) -> str:
    """Asks an LLM for a short, one-sentence guess at a cookie's purpose from
    its name alone — used only as a fallback when the local pattern list in
    data/cookiePatterns.ts (mirrored by classify/describe_cookie_name) has no
    match. Never given the cookie's value."""
    cached = get_cached_cookie_purpose(name)
    if cached is not None:
        return cached

    settings = get_settings()
    if not settings.openrouter_api_key:
        raise OpenRouterError("OPENROUTER_API_KEY is not configured")

    user_content = f'Cookie name: "{name[:MAX_COOKIE_NAME_CHARS]}"'
    if domain:
        user_content += f'\nSet by domain: "{domain}"'

    async with httpx.AsyncClient(timeout=15.0) as client:
        try:
            response = await client.post(
                OPENROUTER_URL,
                headers={
                    "Authorization": f"Bearer {settings.openrouter_api_key}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": settings.openrouter_model,
                    "response_format": {"type": "json_object"},
                    "messages": [
                        {"role": "system", "content": COOKIE_SYSTEM_PROMPT},
                        {"role": "user", "content": user_content},
                    ],
                },
            )
            response.raise_for_status()
            payload = response.json()
            content = payload["choices"][0]["message"]["content"]
            parsed = json.loads(content)
            purpose = str(parsed.get("purpose", "")).strip()[:MAX_COOKIE_PURPOSE_CHARS]
            if not purpose:
                raise ValueError("empty purpose in model output")
        except (KeyError, IndexError, json.JSONDecodeError, ValueError, httpx.HTTPError) as exc:
            raise OpenRouterError(f"OpenRouter returned an unparseable response: {exc}") from exc

    cache_cookie_purpose(name, purpose)
    return purpose
