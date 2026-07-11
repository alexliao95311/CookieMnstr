from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.repositories.scan_repository import latest_scan
from app.repositories.website_repository import list_websites
from app.schemas.website import WebsiteSummary
from app.services.ranking import build_rankings

router = APIRouter()


@router.get("/api/rankings")
def get_rankings(category: str | None = Query(default=None), db: Session = Depends(get_db)) -> dict:
    summaries = [
        WebsiteSummary(
            domain=website.domain,
            display_name=website.display_name,
            category=website.category,
            score=scan.final_score if scan else 0,
            grade=scan.grade if scan else "F",
            last_scanned_at=scan.scanned_at if scan else website.created_at,
        )
        for website in list_websites(db)
        if (scan := latest_scan(db, website.id)) is not None
    ]

    entries = build_rankings(summaries, category=category)
    return {
        "category": category,
        "entries": [{**entry.website.model_dump(), "rank": entry.rank} for entry in entries],
    }
