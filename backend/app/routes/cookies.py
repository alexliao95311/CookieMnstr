from fastapi import APIRouter, HTTPException

from app.schemas.cookie_explanation import CookieExplainRequest, CookieExplainResponse
from app.services.openrouter import OpenRouterError, explain_cookie_purpose, get_cached_cookie_purpose

router = APIRouter()


@router.post("/api/cookies/explain", response_model=CookieExplainResponse)
async def explain_cookie(body: CookieExplainRequest) -> CookieExplainResponse:
    name = body.name.strip()
    if not name:
        raise HTTPException(status_code=422, detail="Cookie name is required")

    was_cached = get_cached_cookie_purpose(name) is not None
    try:
        purpose = await explain_cookie_purpose(name, body.domain)
    except OpenRouterError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    return CookieExplainResponse(name=name, purpose=purpose, cached=was_cached)
