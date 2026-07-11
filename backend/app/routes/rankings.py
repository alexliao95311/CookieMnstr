from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.repositories.scan_repository import latest_scan
from app.repositories.website_repository import get_by_domain, list_websites
from app.schemas.ranking import RankingEntryRead, RankingsResponse
from app.schemas.website import WebsiteSummary
from app.seed.constants import is_demo_domain
from app.services.profile_builder import tracker_count_from_scan
from app.services.ranking import (
    build_ranking_result,
    category_display_name,
    is_rankable,
    normalize_ranking_category,
)

router = APIRouter()


def _eligible_summaries(db: Session) -> tuple[list[WebsiteSummary], int]:
    eligible: list[WebsiteSummary] = []
    excluded = 0
    for website in list_websites(db):
        scan = latest_scan(db, website.id)
        if scan is None:
            continue
        if not is_rankable(website, scan):
            excluded += 1
            continue
        eligible.append(
            WebsiteSummary(
                domain=website.domain,
                display_name=website.display_name,
                category=website.category,
                score=website.current_score if website.current_score is not None else scan.score,
                grade=website.current_grade or scan.grade,  # type: ignore[arg-type]
                last_scanned_at=website.last_scanned_at or scan.created_at,
                is_demo=is_demo_domain(website.domain),
            )
        )
    return eligible, excluded


@router.get("/api/rankings", response_model=RankingsResponse)
def get_rankings(category: str | None = Query(default=None), db: Session = Depends(get_db)) -> RankingsResponse:
    normalized_category = normalize_ranking_category(category)
    eligible, excluded = _eligible_summaries(db)
    result = build_ranking_result(eligible, category=normalized_category)

    if normalized_category and not any(item.category == normalized_category for item in eligible):
        message = f"No rankable websites found in the {category_display_name(normalized_category)} category yet."
    elif not result.entries:
        message = "Not enough comparable websites with recent scans and sufficient evidence."
    else:
        message = None

    entries = [
        RankingEntryRead(
            rank=entry.rank,
            tied_count=entry.tied_count,
            tracker_count=tracker_count_from_scan(latest_scan(db, get_by_domain(db, entry.website.domain).id))
            if get_by_domain(db, entry.website.domain)
            else 0,
            **entry.website.model_dump(),
        )
        for entry in result.entries
    ]

    return RankingsResponse(
        category=result.category,
        category_label=category_display_name(result.category) if result.category else None,
        entries=entries,
        total_ranked=result.total_ranked,
        excluded_insufficient_evidence=excluded,
        message=message,
    )
