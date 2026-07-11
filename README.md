<p align="center">
  <img src="apps/website/public/logo.png" alt="CookieMnstr logo" width="120" />
</p>

<h1 align="center">CookieMnstr</h1>

<p align="center">
  A privacy transparency platform: a Chrome extension, a public website, and a FastAPI backend
  that work together to show what a website actually does with your data — and how that compares
  to what its privacy policy says.
</p>

---

CookieMnstr inspects the site you're currently on for cookies, tracking technologies,
privacy-policy links, and consent-banner dark patterns — entirely in your browser, with cookie
values and browsing history never leaving your device. The public website turns those scans into
searchable profiles, category rankings, and policy-change history.

The core product works fully offline of AI: deterministic browser scanning, rule-based scoring,
and evidence-backed comparisons. An LLM (via OpenRouter) is used only for two optional,
clearly-labeled enhancements: summarizing what a privacy policy actually discloses, and guessing
the purpose of a cookie whose name isn't in the local pattern list.

## Screenshots

| | |
|---|---|
| ![Popup](docs/screenshots/popup.png) | ![Side panel overview](docs/screenshots/sidepanel-overview.png) |
| Toolbar popup — grade at a glance | Side panel — Overview |
| ![Cookies tab](docs/screenshots/sidepanel-cookies.png) | ![Trackers tab](docs/screenshots/sidepanel-trackers.png) |
| Cookies tab, with AI-explained purposes | Trackers tab |
| ![Policy AI analysis](docs/screenshots/sidepanel-policy.png) | ![Full-page analysis](docs/screenshots/analysis-page.png) |
| Policy tab — AI analysis, flags, and highlights | Full-page "open in new tab" analysis view |
| ![Public website home](docs/screenshots/website-home.png) | ![Public website rankings](docs/screenshots/website-rankings.png) |
| Public website — search | Public website — rankings |

*(Placeholders — see [`docs/screenshots/README.md`](docs/screenshots/README.md) for exactly what
to capture and drop in.)*

---

## Core Idea

CookieMnstr compares three layers:

1. **What a website stores** — cookies, their categories, retention
2. **What tracking technologies it loads** — analytics, advertising, session recording, and more
3. **What its privacy policy says** — via AI-assisted, structured disclosure extraction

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

CookieMnstr does not make legal conclusions. It uses neutral, evidence-backed language such as:

- Possible disclosure gap
- Not clearly disclosed
- Could not verify
- Detected on page
- Potential concern

---

## Features

### Chrome Extension

- Automatic, on-load scanning of the current tab — no click required
- Cookie inspection via the Chrome Cookies API — **never reads or stores cookie values**
  - Categorized as essential, preferences, analytics, advertising, or unknown
  - Counts by session/persistent, over-30-days, over-1-year, secure, HttpOnly
  - **AI-generated purpose** for cookies the local pattern list can't classify, from the cookie's
    name alone — shown as a short loading placeholder while in flight
- Tracker detection against a 30+ signature database across analytics, advertising, session
  recording, customer support, social widgets, and tag management — including inline `<script>`
  pattern matching (e.g. `fbq(...)`, `dataLayer.push(...)`), not just `src` URLs
- Privacy-policy, cookie-policy, terms, and "your privacy choices" link discovery, ranked by a
  deterministic scoring system, including links rendered inside an open Shadow DOM
- Consent-banner analysis: identifies Accept/Reject/Manage/Close/Save actions and flags signals
  like a missing reject option, reject requiring more steps than accept, preselected checkboxes,
  a full-viewport blocking overlay, or manipulative wording — **never auto-clicks anything**
- **AI privacy-policy analysis**: fetches the discovered policy server-side and has an LLM
  extract ~23 structured disclosures across 5 categories (data collected, data usage, data
  sharing, user rights, other), then surfaces possible disclosure gaps by comparing those claims
  against what was actually observed on the page. Available for all four policy link types, with
  a dedicated full-page view for reviewing everything at once
- An explainable, rule-based privacy score with rule ID, points, explanation, evidence, and
  confidence per deduction
- Results shown in the toolbar popup and a full Chrome side panel; a toolbar badge shows the
  letter grade the instant a scan completes
- Anonymous scan contribution to the public database — optional, off by default, sanitized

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
- Public scoring methodology and limitations

### Backend

- Accepts sanitized extension scans
- Stores websites, scans, findings, and policy versions
- Safely fetches public privacy policies (SSRF-protected)
- Extracts readable policy text and hashes it to detect real changes
- Uses OpenRouter for structured policy extraction and cookie-purpose guesses — validated with
  Pydantic, cached by content hash / cookie name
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
    |-- OpenRouter structured extraction (policy + cookie purpose)
    |-- Rule-based comparison engine
    |-- Scoring engine
    |-- Ranking engine
    v
PostgreSQL
    |
    v
React Public Website
```

Planned production deployment (see [Roadmap](#roadmap)):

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

- React, TypeScript, Vite, Tailwind CSS
- Chrome Manifest V3, Cookies API, Storage API, Side Panel API
- Content scripts + MutationObservers
- Vitest

### Public Website

- React, TypeScript, Vite, Tailwind CSS
- React Router, TanStack Query, Recharts
- Vitest

### Backend

- Python 3.11+, FastAPI, Pydantic, SQLAlchemy 2
- PostgreSQL, Alembic
- HTTPX, BeautifulSoup / Selectolax
- Pytest
- OpenRouter API

### Optional Automated Scanning

- Playwright, Chromium

### Deployment

- Docker, Docker Compose (implemented)
- DigitalOcean Ubuntu VM, Nginx, Certbot (planned — see [Roadmap](#roadmap))

---

## Repository Structure

```text
cookiemnstr/
├── apps/
│   ├── extension/
│   │   ├── src/
│   │   │   ├── background/       # MV3 service worker
│   │   │   ├── content/          # page-context detectors + observers
│   │   │   ├── popup/
│   │   │   ├── sidepanel/
│   │   │   ├── analysis/         # full-page "open in new tab" policy analysis view
│   │   │   ├── components/
│   │   │   ├── lib/
│   │   │   └── types/
│   │   ├── dev/fixtures/         # manual QA pages (consent-banner examples)
│   │   ├── public/manifest.json
│   │   ├── popup.html / sidepanel.html / analysis.html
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
├── docs/screenshots/
├── docker-compose.yml
├── NOTES.md               # quick-start + what each Docker service does
├── PROGRESS.md            # running build log
├── LICENSE
└── README.md
```

---

## Prerequisites

- Google Chrome
- Git
- Node.js **>= 20.19** (older Node 20.x releases fail to install `vite`'s native bindings)
- Python 3.11+
- Docker Desktop

Optional: Playwright Chromium, Postman/Bruno.

```bash
git --version
node --version
python3 --version
docker --version
docker compose version
```

---

## Quick Start (Docker)

See [`NOTES.md`](NOTES.md) for the full breakdown of what each container does. The short version:

```bash
cp .env.example .env               # fill in OPENROUTER_API_KEY
docker compose up --build
```

| Service | URL |
|---|---|
| Public website | http://localhost:5434 |
| Backend API | http://localhost:5433 |
| API docs | http://localhost:5433/docs |

Rebuild just the extension into `apps/extension/dist`:

```bash
docker compose run --rm extension
```

Then load `apps/extension/dist` in Chrome via `chrome://extensions` → Developer mode → Load
unpacked.

---

## External Accounts

Required: GitHub, [OpenRouter](https://openrouter.ai).
Optional: DigitalOcean + a domain registrar (production deployment), Sentry, Chrome Web Store
developer account (not required for local development — use **Load unpacked**).

---

## Environment Variables

`.env` files are git-ignored and must be created locally — never commit real secrets.

```env
# Root .env (Docker Compose)
POSTGRES_DB=cookiemnstr
POSTGRES_USER=cookiemnstr
POSTGRES_PASSWORD=cookiemnstr
OPENROUTER_API_KEY=
ALLOWED_ORIGINS=http://localhost:5434
VITE_API_BASE_URL=http://localhost:5433

# backend/.env (local, non-Docker backend runs)
DATABASE_URL=postgresql+psycopg://cookiemnstr:cookiemnstr@localhost:5432/cookiemnstr
OPENROUTER_API_KEY=
ALLOWED_ORIGINS=http://localhost:5434

# apps/website/.env and apps/extension/.env
VITE_API_BASE_URL=http://localhost:5433
```

---

## Local Development (without Docker)

```bash
git clone <your-repository-url>
cd cookiemnstr

# 1. Database
docker compose up -d db

# 2. Backend
cd backend
python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload --port 5433

# 3. Website (new terminal)
cd apps/website && npm install && npm run dev

# 4. Extension (new terminal, rebuild after changes)
cd apps/extension && npm install && npm run build
```

Health check: `curl http://localhost:5433/health` → `{"status": "ok"}`

Load the extension: `chrome://extensions` → Developer mode → Load unpacked →
`apps/extension/dist`.

---

## Running Tests

```bash
# Extension
cd apps/extension && npm run test && npm run build

# Website
cd apps/website && npm run test && npm run build

# Backend
cd backend && source venv/bin/activate && pytest

# Everything, via Docker
docker compose up --build
```

---

## How Cookie Detection Works

The background service worker reads only safe metadata via `chrome.cookies.getAll(...)`:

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

It never reads or stores `value`. Cookies are classified against a local pattern list:

```text
_ga        -> analytics
_fbp       -> advertising
sessionid  -> essential / authentication
csrftoken  -> essential / security
(unrecognized) -> AI-generated short guess, from the name only, cached per session
```

For cookies the pattern list doesn't recognize, the extension asks the backend for a short,
plain-language purpose guess based on the cookie's *name alone* — never its value — shown as a
brief loading placeholder while the request is in flight, and cached so it's only requested once
per session.

---

## How Tracker Detection Works

The content script scans:

```javascript
document.querySelectorAll(
  'script[src], iframe[src], img[src], link[rel~="preload"][href], ...'
)
```

...plus inline `<script>` text content, matched against a 30+ signature database spanning
analytics, advertising, session recording, customer support, social widgets, and tag management.
A `MutationObserver` watches for trackers inserted after page load.

CookieMnstr says:

> Meta Pixel was detected on the page.

It does not claim:

> Meta definitely transmitted personal data.

---

## How Policy Detection Works

The extension searches page links (including inside open Shadow DOM subtrees) for phrasing like
Privacy, Privacy Policy, Cookie Policy, Terms, Terms of Service, Your Privacy Choices, Do Not
Sell, CCPA, and GDPR, and ranks candidates deterministically:

```text
Exact "Privacy Policy" text      +50
URL contains /privacy-policy     +40
Same-origin link                 +10
Footer link                      +10
```

The best link per category is sent to the backend, which:

1. Safely fetches the public HTML page (SSRF-protected)
2. Removes scripts, styles, and navigation
3. Extracts readable text and hashes it (only re-analyzes on real content changes)
4. Sends the text to OpenRouter for structured extraction across 5 disclosure categories
5. Validates the result with Pydantic

---

## How Consent-Banner Detection Works

The extension identifies likely banners via known CMP id/class patterns, `role="dialog"`, fixed
positioning, and keyword text, then looks for Accept/Reject/Manage/Close/Save actions and flags:

- Accept button without a visible reject button
- Reject requiring more steps than accept
- Accept significantly more visually prominent than reject
- Nonessential categories preselected
- Banner blocking most of the viewport
- Manipulative or unclear wording (e.g. implied consent by continuing to browse)

The extension never automatically clicks any button.

---

## How AI Policy Analysis Works

Once a policy link is found, the extension can ask the backend to scrape and analyze it. The
backend extracts ~23 structured disclosures (data collected, data usage, data sharing, user
rights, other), each a `{value, evidence, confidence}` triple — never a score. The extension then
derives possible disclosure gaps client-side by comparing those disclosures against what was
actually observed on the page:

```text
Observed:  advertising tracker detected
Policy:    data_sharing.advertisers = "not_mentioned"
Flag:      Possible disclosure gap: advertising technology detected
```

Results are cached per policy URL for the browsing session, so switching between the compact
side-panel view and the full-page "open in new tab" view never requires re-running the analysis.

---

## Privacy Scoring

```text
Trackers                  30 points
Cookie practices          25 points
Consent-banner design     20 points
Transparency              15 points
```

Every deduction includes a rule ID, points, explanation, evidence, and confidence:

```text
Starting score                            100
Three advertising trackers detected       -9
Two cookies lasting over one year         -6
No clear reject option                    -8
Final score                               77
Grade                                     C
```

---

## Automated Scanning With Playwright (optional)

```bash
cd backend
source venv/bin/activate
pip install playwright
python -m playwright install chromium   # add --with-deps on Ubuntu
```

Automated scans use a strict domain allowlist, block private/metadata network addresses, avoid
logins/forms/downloads/automatic consent clicks, and enforce time and response-size limits.

---

## API Overview

```text
GET  /health
GET  /api/websites
GET  /api/websites/{domain}
GET  /api/websites/{domain}/scans
GET  /api/websites/{domain}/score-history
GET  /api/websites/{domain}/policy-history
POST /api/scans
POST /api/policies/analyze
POST /api/cookies/explain
POST /api/websites/{domain}/compare
GET  /api/rankings
POST /api/admin/scan/{domain}          # protected, requires ADMIN_SCAN_KEY
```

---

## Data Safety Rules

CookieMnstr must never collect or transmit: cookie values, authentication tokens, authorization
headers, passwords, form contents, private messages, full browsing history, or page contents
containing personal information. The backend rejects scan payloads containing suspicious fields
(`value`, `cookie_value`, `token`, `authorization`).

Anonymous scan contribution is optional, off by default, clearly explained, sanitized before
transmission, and non-blocking if the backend is unavailable.

---

## Security Requirements

- HTTPS in production; PostgreSQL never publicly exposed
- Secrets only in environment variables
- SSRF protections on policy fetching (blocks private/metadata IP ranges, limits redirects/size/timeouts)
- Deterministic scoring; OpenRouter output validated with Pydantic
- OpenRouter key never exposed to the website or extension
- Neutral, evidence-backed warning language throughout

---

## Limitations

CookieMnstr is an informational transparency tool. It does not determine legal compliance,
replace privacy lawyers, confirm every piece of data transmitted, guarantee a privacy policy is
accurate, detect every tracker, or fully analyze logged-in behavior. Website behavior may vary by
region, login status, consent choice, ad blockers, experiment group, and time of scan — every
result includes scan context and a timestamp.

Closed Shadow DOM subtrees and content inside cross-origin iframes are not currently reachable by
the content script; AI-assisted features require the backend running with `OPENROUTER_API_KEY`
configured and degrade gracefully (falling back to the deterministic rule-based results) when
it isn't.

---

## Roadmap

- Production deployment config (Nginx + Docker Compose for a single VM)
- Chrome Web Store publication
- Policy-change notifications and user watchlists
- More tracker signatures and network-request observation
- Regional scan comparison, Firefox support
- Policy-language diff viewer
- Cross-origin iframe and closed-Shadow-DOM coverage

---

## Contributing

```bash
git checkout -b feature/your-change
# make one focused change, add or update tests
git commit -m "Add your change"
git push origin feature/your-change
```

Open a pull request. See [`PROGRESS.md`](PROGRESS.md) for the running build log of what's been
implemented and verified.

---

## License

[MIT](LICENSE)

---

## Disclaimer

CookieMnstr provides automated observations and summaries for educational and informational
purposes only. Findings are not legal conclusions, and automated policy analysis may be
incomplete or incorrect. Review original website policies and consult qualified professionals
when legal or compliance advice is required.
