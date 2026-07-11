from fastapi import APIRouter, Depends, Header, HTTPException

from app.config import Settings, get_settings
from app.services.playwright_scanner import DomainNotAllowedError, run_standardized_scan

router = APIRouter()

SCAN_ALLOWLIST = {"example.com", "example.org"}


def require_admin_key(x_admin_key: str = Header(default=""), settings: Settings = Depends(get_settings)) -> None:
    if not settings.admin_scan_key or x_admin_key != settings.admin_scan_key:
        raise HTTPException(status_code=403, detail="Invalid or missing admin scan key")


@router.post("/api/admin/scan/{domain}", dependencies=[Depends(require_admin_key)])
async def trigger_standardized_scan(domain: str) -> dict:
    try:
        result = await run_standardized_scan(domain, SCAN_ALLOWLIST)
    except DomainNotAllowedError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    return {
        "domain": result.domain,
        "script_count": len(result.script_srcs),
        "iframe_count": len(result.iframe_srcs),
        "cookie_count": len(result.cookie_names),
    }
