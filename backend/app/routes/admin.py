from fastapi import APIRouter, Depends, Header, HTTPException
from sqlalchemy.orm import Session

from app.config import Settings, get_settings
from app.database import get_db
from app.schemas.scan import ScanRead
from app.seed.constants import AUTOMATED_SCAN_ALLOWLIST
from app.services.automated_scan_ingest import persist_automated_scan, scan_to_read
from app.services.automated_scanner import DomainNotAllowedError, ScanTimeoutError, run_automated_scan
from app.utils.domain import InvalidDomainError, validate_domain

router = APIRouter()


def require_admin_key(x_admin_key: str = Header(default=""), settings: Settings = Depends(get_settings)) -> None:
    if not settings.admin_scan_key or x_admin_key != settings.admin_scan_key:
        raise HTTPException(status_code=403, detail="Invalid or missing admin scan key")


@router.post("/api/admin/scan/{domain}", response_model=ScanRead, dependencies=[Depends(require_admin_key)])
async def trigger_standardized_scan(
    domain: str,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> ScanRead:
    try:
        normalized_domain = validate_domain(domain)
    except InvalidDomainError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    target_url = settings.scan_target_overrides.get(normalized_domain)
    try:
        result = await run_automated_scan(
            normalized_domain,
            allowlist=AUTOMATED_SCAN_ALLOWLIST,
            target_url=target_url,
        )
    except DomainNotAllowedError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except ScanTimeoutError as exc:
        raise HTTPException(status_code=504, detail=str(exc)) from exc

    scan = persist_automated_scan(db, result)
    return scan_to_read(scan)
