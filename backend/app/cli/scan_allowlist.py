"""CLI for scanning the hackathon demo allowlist with Playwright."""

from __future__ import annotations

import argparse
import asyncio
import sys

from app.config import get_settings
from app.database import SessionLocal
from app.seed.constants import AUTOMATED_SCAN_ALLOWLIST, FIXTURE_SCAN_DOMAINS
from app.services.automated_scan_ingest import persist_automated_scan
from app.services.automated_scanner import DomainNotAllowedError, ScanTimeoutError, run_automated_scan
from app.services.scorer import compute_score


def _target_url_for_domain(domain: str, base_url: str | None) -> str | None:
    if not base_url:
        return None
    fixture_name = FIXTURE_SCAN_DOMAINS.get(domain)
    if not fixture_name:
        return None
    return f"{base_url.rstrip('/')}/{fixture_name}/"


async def _scan_domains(domains: list[str], *, persist: bool, base_url: str | None) -> int:
    failures = 0
    for domain in domains:
        target_url = _target_url_for_domain(domain, base_url)
        try:
            result = await run_automated_scan(domain, allowlist=AUTOMATED_SCAN_ALLOWLIST, target_url=target_url)
        except (DomainNotAllowedError, ScanTimeoutError) as exc:
            print(f"[failed] {domain}: {exc}", file=sys.stderr)
            failures += 1
            continue

        artifacts = result.artifacts
        score, grade, _ = compute_score(
            artifacts.trackers,
            artifacts.cookie_summary,
            artifacts.consent_banner,
            artifacts.policy_best,
        )
        print(
            f"[ok] {domain} score={score} grade={grade} "
            f"trackers={len(artifacts.trackers)} cookies={artifacts.cookie_summary.total} "
            f"banner={'yes' if artifacts.consent_banner.detected else 'no'}"
        )
        if persist:
            db = SessionLocal()
            try:
                scan = persist_automated_scan(db, result)
                print(f"     saved scan id={scan.id} score={scan.score} grade={scan.grade}")
            finally:
                db.close()
    return failures


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Run standardized Playwright scans for demo allowlist domains.")
    parser.add_argument(
        "--domains",
        nargs="*",
        default=sorted(AUTOMATED_SCAN_ALLOWLIST),
        help="Domains to scan (default: full demo allowlist)",
    )
    parser.add_argument(
        "--persist",
        action="store_true",
        help="Save scan results to the database",
    )
    parser.add_argument(
        "--fixture-base-url",
        default=get_settings().fixture_scan_base_url,
        help="Optional local fixture server base URL (e.g. http://127.0.0.1:5599)",
    )
    args = parser.parse_args(argv)
    failures = asyncio.run(_scan_domains(args.domains, persist=args.persist, base_url=args.fixture_base_url))
    return 1 if failures else 0


if __name__ == "__main__":
    raise SystemExit(main())
