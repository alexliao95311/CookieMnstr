import json

import httpx
from pydantic import ValidationError

from app.config import get_settings
from app.schemas.policy import StructuredPolicyClaims

OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions"

SYSTEM_PROMPT = """You extract structured privacy-policy disclosures from raw policy text.
Respond with a single JSON object with exactly these keys, each set to one of
"disclosed", "not_mentioned", or "unclear":
advertising_sharing, analytics_usage, browsing_activity, retention_period, third_party_sharing.
Do not include any other text, explanation, or markdown formatting."""


class OpenRouterError(RuntimeError):
    pass


async def extract_policy_claims(policy_text: str) -> StructuredPolicyClaims:
    """Sends policy text to OpenRouter and validates the structured response.
    OpenRouter only extracts claims here — it never computes the final score."""
    settings = get_settings()
    if not settings.openrouter_api_key:
        raise OpenRouterError("OPENROUTER_API_KEY is not configured")

    truncated_text = policy_text[:20000]

    async with httpx.AsyncClient(timeout=30.0) as client:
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
        payload = response.json()

    try:
        content = payload["choices"][0]["message"]["content"]
        claims_json = json.loads(content)
        return StructuredPolicyClaims.model_validate(claims_json)
    except (KeyError, IndexError, json.JSONDecodeError, ValidationError) as exc:
        raise OpenRouterError(f"OpenRouter returned an unparseable response: {exc}") from exc
