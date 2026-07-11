# Playwright automated scanning

ConsentCheck can populate rankings with standardized **automated scans** using headless Chromium via [Playwright](https://playwright.dev/python/).

## Install Chromium

From the `backend` directory:

```bash
pip install -r requirements.txt
playwright install chromium
```

For Debian/Ubuntu Docker images, install OS dependencies as well:

```bash
playwright install --with-deps chromium
```

The backend Docker image runs this during build so admin scans work inside the container.

## Configuration

| Variable | Purpose |
|----------|---------|
| `ADMIN_SCAN_KEY` | Required secret for `POST /api/admin/scan/{domain}` (`X-Admin-Key` header) |
| `FIXTURE_SCAN_BASE_URL` | Optional local fixture server base URL for demo domains (e.g. `http://127.0.0.1:5599`) |

Automated scans only run for fictional `*-demo.com` domains listed in `app/seed/constants.py`. Real company domains are rejected.

## Admin API

```bash
curl -X POST "http://localhost:5433/api/admin/scan/clean-demo.com" \
  -H "X-Admin-Key: $ADMIN_SCAN_KEY"
```

Returns a persisted scan with `source: "automated"` and server-computed score/findings.

## CLI allowlist scan

Serve fixture pages locally (optional), then scan the demo allowlist:

```bash
# Terminal 1: serve fixture HTML under /clean-site/, /analytics-heavy/, etc.
python -m http.server 5599 --directory backend/tests/fixtures/sites

# Terminal 2: run scans and persist
cd backend
FIXTURE_SCAN_BASE_URL=http://127.0.0.1:5599 \
ADMIN_SCAN_KEY=dev-admin-key \
python -m app.cli.scan_allowlist --persist --domains clean-demo.com analytics-demo.com
```

## Scan sources

| `source` | Meaning |
|----------|---------|
| `automated` | Playwright standardized scanner |
| `extension` | Chrome extension upload |
| `seed` | Seeded demonstration data (not a live scan) |

## Safety constraints

Automated scans use a fresh logged-out browser context and **observe only**:

- No login, form submission, button clicks, or downloads
- Navigation timeout and overall scan duration limits
- Response size limits and private-network URL blocking
- Domain allowlist for hackathon demo domains only
