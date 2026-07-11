# CookieMnstr

CookieMnstr is a privacy transparency platform made up of a Chrome extension, a public website, and a FastAPI backend.

The Chrome extension automatically inspects the current website for cookies, tracking technologies, privacy-policy links, terms links, and possible consent-banner dark patterns. The public website turns standardized scans into evidence-backed website profiles, warnings, rankings, and policy-change histories.

CookieMnstr is designed to remain useful even without AI. Deterministic browser scanning, rule-based scoring, and evidence-backed comparisons form the core product. OpenRouter is used only to convert long privacy policies into structured data.

---

## Core Idea

CookieMnstr compares three layers:

1. **What a website stores**
2. **What tracking technologies it loads**
3. **What its privacy policy says**

Example:

```text
Observed behavior:
- Meta Pixel detected
- Google Analytics detected
- 5 persistent advertising cookies

Privacy policy:
- Advertising-related data sharing was not clearly identified

Finding:
- Possible disclosure gap
```

CookieMnstr does not make legal conclusions. It uses neutral language such as:

- Possible disclosure gap
- Not clearly disclosed
- Could not verify
- Detected technology
- Potential concern

---

## Main Features

### Chrome Extension

-- Detects cookies on the current website
- Never stores or uploads cookie values
- Categorizes cookies as:
  - Essential or authentication
  - Preferences
  - Analytics
  - Advertising
  - Unknown
- Detects common trackers and third-party services
- Finds privacy-policy, cookie-policy, terms, and legal links
- Analyzes cookie consent banners
- Flags possible dark patterns
- Produces an explainable privacy score
- Displays results in a popup and Chrome side panel
- Optionally contributes sanitized scans to the public database

### Public Website

- Searchable website privacy profiles
- Category-based rankings
- Score and grade breakdowns
- Tracker and cookie summaries
- Evidence-backed warnings
- Privacy-policy summaries
- Policy-versus-behavior comparisons
- Privacy score history
- Policy change timelines
- Recently improved and declined websites
- Public scoring methodology and limitations

### Backend

- Accepts sanitized extension scans
- Stores websites, scans, findings, and policy versions
- Safely fetches public privacy policies
- Extracts readable policy text
- Uses OpenRouter for structured policy extraction
- Compares observed behavior against policy claims
- Generates deterministic warnings and scores
- Supports rankings and historical comparisons
- Optionally runs standardized Playwright scans

---

## Architecture

```text
Chrome Extension
    |
    | Optional sanitized scan results
    v
FastAPI Backend
    |
    |-- Policy fetching
    |-- OpenRouter structured extraction
    |-- Rule-based comparison engine
    |-- Scoring engine
    |-- Ranking engine
    v
PostgreSQL
    |
    v
React Public Website
```

Production deployment:

```text
Internet
   |
   v
Nginx
   |----------------------|
   v                      v
React Website         FastAPI API
                          |
                          v
                     PostgreSQL
```

---

## Tech Stack

### Chrome Extension

- React
- TypeScript
- Vite
- Tailwind CSS
- Chrome Manifest V3
- Chrome Cookies API
- Chrome Storage API
- Chrome Side Panel API
- Content scripts
- Vitest

### Public Website

- React
- TypeScript
- Vite
- Tailwind CSS
- React Router
- TanStack Query
- Recharts
- Vitest

### Backend

- Python 3.11+
- FastAPI
- Pydantic
- SQLAlchemy 2
- PostgreSQL
- Alembic
- HTTPX
- BeautifulSoup or Selectolax
- Pytest
- OpenRouter API

### Optional Automated Scanning

- Playwright
- Chromium

### Deployment

- DigitalOcean Ubuntu VM
- Docker
- Docker Compose
- Nginx
- Certbot
- GitHub

---

## Repository Structure

```text
cookiemnstr/
├── apps/
│   ├── extension/
│   │   ├── src/
│   │   │   ├── background/
│   │   │   ├── content/
│   │   │   ├── popup/
│   │   │   ├── sidepanel/
│   │   │   ├── components/
│   │   │   ├── lib/
│   │   │   └── types/
│   │   ├── public/
│   │   │   └── manifest.json
│   │   ├── popup.html
│   │   ├── sidepanel.html
│   │   ├── package.json
│   │   └── vite.config.ts
│   │
│   └── website/
│       ├── src/
│       │   ├── components/
│       │   ├── pages/
│       │   ├── api/
│       │   ├── hooks/
│       │   └── types/
│       ├── package.json
│       └── vite.config.ts
│
├── backend/
│   ├── app/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── repositories/
│   │   ├── config.py
│   │   ├── database.py
│   │   └── main.py
│   ├── tests/
│   ├── alembic/
│   ├── Dockerfile
│   └── requirements.txt
│
├── docker-compose.yml
├── .env
├── backend/.env
├── apps/website/.env
├── apps/extension/.env
└── README.md
```

---

## Prerequisites

Install the following before development:

- Google Chrome
- Git
- Node.js LTS
- Python 3.11+
- Docker Desktop
- VS Code or another editor

Optional:

- Claude Code
- Postman or Bruno
- Playwright Chromium

## Run with Docker

With the root `.env` in place, start PostgreSQL, the API, the public website, and build the Chrome extension:

```bash
docker compose up --build
```

The website is available at `http://localhost:5434`, the API at `http://localhost:5433`, and interactive API docs at `http://localhost:5433/docs`. Source directories are mounted into the development containers, so backend and website changes reload automatically.

Rebuild only the Chrome extension into `apps/extension/dist` when needed:

```bash
docker compose run --rm extension
```

Load that directory as an unpacked extension in Chrome. Stop the stack with `docker compose down`; add `-v` to also delete the local PostgreSQL volume.

Check your installations:

```bash
git --version
node --version
npm --version
python3 --version
docker --version
docker compose version
```

---

## External Accounts

Required:

- GitHub
- OpenRouter
- DigitalOcean
- Domain registrar

Optional:

- Sentry
- Chrome Web Store developer account

A Chrome Web Store account is not required for hackathon development. The extension can be loaded locally with Chrome's **Load unpacked** feature.

---

## Environment Variables

Use the real env files already in the repo:

- Root `.env` for Docker Compose and shared secrets
- `backend/.env` for local backend runs
- `apps/website/.env` and `apps/extension/.env` for `VITE_API_BASE_URL`

```env
# Root .env
POSTGRES_DB=cookiemnstr
POSTGRES_USER=cookiemnstr
POSTGRES_PASSWORD=cookiemnstr
OPENROUTER_API_KEY=
ALLOWED_ORIGINS=http://localhost:5434
VITE_API_BASE_URL=http://localhost:5433

# backend/.env
DATABASE_URL=postgresql+psycopg://cookiemnstr:cookiemnstr@localhost:5432/cookiemnstr
ALLOWED_ORIGINS=http://localhost:5434

# apps/website/.env and apps/extension/.env
VITE_API_BASE_URL=http://localhost:5433
```

Never commit real secrets.

---

## Local Development

### 1. Clone the repository

```bash
git clone <your-repository-url>
cd cookiemnstr
```

### 2. Start PostgreSQL

```bash
docker compose up -d db
```

Do not expose PostgreSQL publicly.

### 3. Start the backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload --port 5433
```

Backend:

```text
http://localhost:5433
```

FastAPI documentation:

```text
http://localhost:5433/docs
```

Health check:

```bash
curl http://localhost:5433/health
```

Expected response:

```json
{
  "status": "ok"
}
```

### 4. Start the public website

```bash
cd apps/website
npm install
npm run dev
```

Website:

```text
http://localhost:5434
```

### 5. Build the Chrome extension

```bash
cd apps/extension
npm install
npm run build
```

Load it into Chrome:

1. Open `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked**
4. Select `apps/extension/dist`
5. Open a website
6. Click the CookieMnstr extension icon

---

## Running Tests

### Extension

```bash
cd apps/extension
npm run test
npm run build
```

### Website

```bash
cd apps/website
npm run test
npm run build
```

### Backend

```bash
cd backend
source .venv/bin/activate
pytest
```

### Full Docker Build

```bash
docker compose up --build
```

---

## How Cookie Detection Works

The extension background service worker uses the Chrome Cookies API:

```javascript
chrome.cookies.getAll(...)
```

CookieMnstr reads only safe metadata:

```json
{
  "name": "_ga",
  "domain": ".example.com",
  "secure": true,
  "httpOnly": false,
  "session": false,
  "expirationDate": 1812345678
}
```

CookieMnstr must never store or upload:

```json
{
  "value": "secret-cookie-value"
}
```

Cookies are classified using known patterns and metadata.

Examples:

```text
_ga        -> analytics
_fbp       -> advertising
sessionid  -> authentication
csrftoken  -> essential or security
unknown    -> unknown
```

The extension also evaluates:

- Session versus persistent
- First-party versus third-party
- Expiration duration
- Secure flag
- HttpOnly flag
- SameSite setting

---

## How Tracker Detection Works

The extension content script scans:

```javascript
document.querySelectorAll(
  "script[src], iframe[src], img[src], link[href]"
)
```

Detected URLs are compared against a local signature database.

Examples:

```text
google-analytics.com    -> Google Analytics
googletagmanager.com    -> Google Tag Manager
connect.facebook.net    -> Meta Pixel
hotjar.com              -> Hotjar
clarity.ms              -> Microsoft Clarity
```

A `MutationObserver` watches for trackers inserted after page load.

CookieMnstr says:

> Meta Pixel was detected on the page.

It does not claim:

> Meta definitely transmitted personal data.

Detecting a technology is not the same as confirming the exact information transmitted.

---

## How Policy Detection Works

The extension searches page links for terms such as:

- Privacy
- Privacy Policy
- Cookie Policy
- Terms
- Terms of Service
- Legal
- Your Privacy Choices
- Do Not Sell

Candidates are ranked using deterministic rules.

Example:

```text
Exact "Privacy Policy" text      +50
URL contains /privacy-policy     +40
Same-origin link                 +10
Footer link                      +10
```

The highest-ranked policy URL is sent to the backend.

The backend:

1. Safely fetches the public HTML page
2. Removes scripts, styles, navigation, and repeated layout text
3. Extracts readable policy text
4. Calculates a SHA-256 content hash
5. Saves a new version only when the content changes
6. Sends the policy text to OpenRouter for structured extraction
7. Validates the result with Pydantic

---

## How Consent-Banner Detection Works

The extension looks for visible dialogs and overlays containing terms such as:

- Cookie
- Consent
- Accept all
- Reject all
- Manage preferences
- Save choices

It checks for possible warning signals:

- Accept button without a visible reject button
- Reject requires more steps than accept
- Accept is much more visually prominent
- Nonessential categories appear preselected
- Banner blocks page access
- Manipulative or unclear wording

The extension does not automatically click consent buttons.

---

## How Policy Comparison Works

Observed behavior:

```json
{
  "meta_pixel_detected": true,
  "session_recording_detected": true,
  "long_lived_advertising_cookies": 4
}
```

Structured policy analysis:

```json
{
  "advertising_sharing": "not_mentioned",
  "browsing_activity": "unclear",
  "retention_period": "unclear"
}
```

A deterministic rules engine may generate:

```text
Possible disclosure gap

Meta advertising technology was detected, but advertising-related
data sharing was not clearly identified in the analyzed policy.
```

OpenRouter extracts structured policy claims. It does not calculate the final privacy score.

---

## Privacy Scoring

ConsentCheck uses an explainable scoring system.

Example categories:

```text
Trackers                  30 points
Cookie practices          25 points
Consent-banner design     20 points
Transparency              15 points
Security flags            10 points
```

Every deduction must include:

- Rule ID
- Points deducted
- Explanation
- Evidence
- Confidence

Example:

```text
Starting score                            100
Three advertising trackers detected       -9
Two cookies lasting over one year          -6
No clear reject option                     -8
Clear privacy-policy link                  +0
Final score                                77
Grade                                      C
```

The exact methodology should remain public and versioned.

---

## Automated Scanning With Playwright

Playwright is optional for the MVP.

It allows the backend to launch a controlled headless Chromium browser and perform standardized, logged-out website scans.

Example flow:

```text
FastAPI scan job
    |
    v
Launch fresh Chromium context
    |
    v
Open allowlisted public website
    |
    v
Inspect cookies, scripts, iframes, and policy links
    |
    v
Save sanitized scan
    |
    v
Close browser context
```

Install it with:

```bash
cd backend
source .venv/bin/activate
pip install playwright
python -m playwright install chromium
```

On Ubuntu:

```bash
python -m playwright install --with-deps chromium
```

Automated scans should:

- Use a strict domain allowlist
- Block private network addresses
- Avoid logins
- Avoid form submission
- Avoid downloads
- Avoid automatic consent clicks
- Enforce time and response-size limits

---

## API Overview

Initial endpoints:

```text
GET  /health
GET  /api/websites
GET  /api/websites/{domain}
GET  /api/websites/{domain}/scans
POST /api/scans
POST /api/policies/analyze
POST /api/websites/{domain}/compare
GET  /api/rankings
GET  /api/websites/{domain}/policy-history
GET  /api/websites/{domain}/score-history
```

Optional protected scanner endpoint:

```text
POST /api/admin/scan/{domain}
```

---

## Data Safety Rules

ConsentCheck must never collect or transmit:

- Cookie values
- Authentication tokens
- Authorization headers
- Passwords
- Form contents
- Private messages
- Full browsing history
- Page contents containing personal information

The backend should reject scan payloads containing suspicious fields such as:

```text
value
cookie_value
token
authorization
```

Anonymous scan contribution should be:

- Optional
- Off by default
- Clearly explained
- Sanitized before transmission
- Non-blocking if the backend is unavailable

---

## Security Requirements

- Use HTTPS in production
- Keep PostgreSQL private
- Keep Redis private if added
- Store secrets only in environment variables
- Validate all extension payloads
- Add SSRF protections to policy fetching
- Block private and metadata IP ranges
- Limit redirects, response sizes, and timeouts
- Use deterministic scoring
- Validate OpenRouter JSON with Pydantic
- Do not expose the OpenRouter key to the website or extension
- Use neutral, evidence-backed warning language

---

## Production Deployment

The project is designed to run on one DigitalOcean Ubuntu VM.

### Services

- Nginx
- React website
- FastAPI backend
- PostgreSQL
- Optional Redis
- Optional Playwright worker

### Start production containers

```bash
docker compose -f docker-compose.prod.yml up -d --build
```

### Run database migrations

```bash
docker compose -f docker-compose.prod.yml exec backend alembic upgrade head
```

### Check containers

```bash
docker compose -f docker-compose.prod.yml ps
```

### Check API health

```bash
curl https://your-domain.com/api/health
```

### View logs

```bash
docker compose -f docker-compose.prod.yml logs -f
```

PostgreSQL and Redis must not expose public ports.

---

## Hackathon MVP

The minimum complete product should include:

### Extension

- Current-domain detection
- Cookie metadata scan
- Tracker detection
- Policy-link discovery
- Consent-banner analysis
- Explainable local score
- Side-panel results

### Backend

- Scan ingestion
- PostgreSQL storage
- Safe policy fetching
- OpenRouter structured analysis
- Deterministic comparison rules
- Ranking endpoints

### Website

- Search
- Rankings
- Website profile pages
- Score breakdown
- Warnings
- Policy summary
- Policy history
- Methodology page

### Demo

Use at least two controlled demo sites:

1. A transparent site whose policy matches its observed behavior
2. A questionable site with trackers or cookie practices that are not clearly described

---

## Suggested Demo Flow

1. Open the controlled questionable website
2. Open the ConsentCheck extension
3. Show detected cookies
4. Show detected trackers
5. Show consent-banner warnings
6. Show the automatically discovered privacy policy
7. Show the possible policy-versus-behavior mismatch
8. Open the full public website profile
9. Show its score breakdown and category ranking
10. Show a historical policy change
11. Explain that cookie values and browsing history never leave the browser

---

## Limitations

ConsentCheck is an informational transparency tool.

It does not:

- Determine legal compliance
- Replace privacy lawyers
- Confirm every piece of data transmitted
- Guarantee that a privacy policy is accurate
- Detect all trackers
- Fully analyze logged-in behavior
- Replace accessibility or security audits

Website behavior may vary by:

- Region
- Login status
- Browser configuration
- Consent choice
- Ad blockers
- Experiment group
- Time of scan

Every public result should include scan context and timestamp.

---

## Future Improvements

- Chrome Web Store publication
- Policy-change notifications
- User watchlists
- More tracker signatures
- Network-request observation
- Privacy-friendly alternatives
- Regional scan comparison
- Firefox support
- Policy-language diff viewer
- Community evidence reports
- Public rule-version history
- Company response and correction process

---

## Contributing

1. Create a branch
2. Make one focused change
3. Add or update tests
4. Run all relevant checks
5. Open a pull request

Example:

```bash
git checkout -b feature/cookie-classification
git add .
git commit -m "Add cookie classification rules"
git push origin feature/cookie-classification
```

---

## License

Add your chosen license before public release.

For a hackathon project, the MIT License is a common option.

---

## Disclaimer

ConsentCheck provides automated observations and summaries for educational and informational purposes only. Findings are not legal conclusions, and automated policy analysis may be incomplete or incorrect. Users should review original website policies and consult qualified professionals when legal or compliance advice is required.
