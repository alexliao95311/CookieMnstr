import pytest

from app.services.openrouter import OpenRouterError, extract_policy_claims


@pytest.mark.asyncio
async def test_extract_policy_claims_requires_api_key():
    with pytest.raises(OpenRouterError):
        await extract_policy_claims("Some policy text")
