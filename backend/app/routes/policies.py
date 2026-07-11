from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.policy_version import PolicyVersion
from app.repositories.policy_repository import latest_policy_version
from app.repositories.scan_repository import latest_scan
from app.repositories.website_repository import get_by_domain, get_or_create
from app.schemas.policy import PolicyAnalyzeRequest, PolicyAnalyzeResponse, TEXT_PREVIEW_LIMIT
from app.schemas.structured_policy import StructuredPolicyAnalysis, summary_from_analysis
from app.services.openrouter import (
    OpenRouterError,
    cache_analysis,
    extract_structured_policy_analysis,
    get_cached_analysis,
)
from app.services.policy_extractor import extract_readable_text, hash_content, text_preview
from app.services.policy_fetcher import (
    PolicyFetchError,
    UnsafeUrlError,
    fetch_policy_html,
    fetch_rendered_policy_html,
)
from app.utils.domain import InvalidDomainError, validate_domain

router = APIRouter()

# Below this, the static HTML almost certainly didn't contain the real policy
# body (e.g. a JS-rendered SPA that hydrates the text client-side) — a real
# privacy policy is realistically thousands of characters, not a couple
# hundred, so this is a conservative "clearly failed" threshold, not a
# "clearly succeeded" one.
MIN_USABLE_TEXT_CHARS = 400


def _analysis_from_stored(data: dict) -> StructuredPolicyAnalysis:
    clean = {key: value for key, value in data.items() if key != "summary"}
    return StructuredPolicyAnalysis.model_validate(clean)


def _stored_analysis_is_complete(data: dict) -> bool:
    if not data:
        return False
    try:
        _analysis_from_stored(data)
        return True
    except Exception:
        return False


@router.post("/api/policies/analyze", response_model=PolicyAnalyzeResponse)
async def analyze_policy(body: PolicyAnalyzeRequest, db: Session = Depends(get_db)) -> PolicyAnalyzeResponse:
    try:
        normalized_domain = validate_domain(body.domain)
    except InvalidDomainError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    try:
        html = await fetch_policy_html(body.policy_url)
    except UnsafeUrlError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except PolicyFetchError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    extracted_text = extract_readable_text(html)

    if len(extracted_text) < MIN_USABLE_TEXT_CHARS:
        # The static fetch almost certainly missed the real policy body (a
        # JS-rendered SPA, or content hydrated from a <script> JSON payload
        # our extractor correctly strips as executable code). Re-fetch with
        # a headless browser so the AI actually sees the full policy text.
        try:
            rendered_html = await fetch_rendered_policy_html(body.policy_url)
            rendered_text = extract_readable_text(rendered_html)
            if len(rendered_text) > len(extracted_text):
                html, extracted_text = rendered_html, rendered_text
        except (UnsafeUrlError, PolicyFetchError):
            pass  # Keep the shorter static-fetch text rather than failing the request.

    content_hash = hash_content(extracted_text)
    website = get_or_create(db, normalized_domain)
    existing = latest_policy_version(db, website.id)
    changed = existing is None or existing.content_hash != content_hash

    analysis_cached = False
    structured_analysis: StructuredPolicyAnalysis

    if existing and existing.content_hash == content_hash and _stored_analysis_is_complete(
        existing.structured_analysis
    ):
        structured_analysis = _analysis_from_stored(existing.structured_analysis)
        cache_analysis(content_hash, structured_analysis)
        analysis_cached = True
    elif get_cached_analysis(content_hash) is not None:
        structured_analysis = get_cached_analysis(content_hash)  # type: ignore[assignment]
        analysis_cached = True
    else:
        try:
            structured_analysis = await extract_structured_policy_analysis(
                extracted_text,
                content_hash=content_hash,
            )
        except OpenRouterError as exc:
            raise HTTPException(status_code=502, detail=str(exc)) from exc

    analysis_payload = structured_analysis.model_dump()
    analysis_payload["summary"] = summary_from_analysis(structured_analysis)

    if changed:
        db.add(
            PolicyVersion(
                website_id=website.id,
                policy_url=body.policy_url,
                content_hash=content_hash,
                raw_text=extracted_text,
                structured_analysis=analysis_payload,
            )
        )
        db.commit()
    elif existing and not _stored_analysis_is_complete(existing.structured_analysis):
        existing.structured_analysis = analysis_payload
        db.commit()

    return PolicyAnalyzeResponse(
        policy_url=body.policy_url,
        character_count=len(extracted_text),
        content_hash=content_hash,
        changed=changed,
        text_preview=text_preview(extracted_text, TEXT_PREVIEW_LIMIT),
        structured_analysis=structured_analysis,
        analysis_cached=analysis_cached,
    )
