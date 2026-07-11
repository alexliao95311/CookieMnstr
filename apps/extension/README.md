# CookieMnstr — Chrome extension

A Manifest V3 Chrome extension (React + TypeScript + Vite + Tailwind CSS) that inspects the
current website for cookies, trackers, consent-banner dark patterns, and privacy-policy links,
entirely in the browser.

## Structure

```
src/
  background/serviceWorker.ts   MV3 service worker: cookie scan, scoring, storage, messaging
  content/contentScript.ts      injected script: page info, tracker/policy/banner detection
  popup/                        toolbar popup (domain, grade, scan status, "open side panel")
  sidepanel/                    side panel report (Overview / Cookies / Trackers / Policy / Warnings tabs)
  components/                   shared presentational components
  lib/                          scoring, sanitization, storage, API client
  data/                         cookie-pattern and tracker-signature tables
  types/                        shared TypeScript types, incl. inter-component message types
public/manifest.json            MV3 manifest
popup.html / sidepanel.html     entry HTML pages (built as a normal Vite multi-page app)
```

The background service worker and content script cannot be ES modules, so they are built
as separate self-contained bundles — see `vite.background.config.ts` and `vite.content.config.ts`.

## Permissions

Only what's used, nothing more:

- `cookies` — read cookie metadata (name/domain/flags/expiry) for the active site; values are
  never read or stored
- `storage` — cache scan results and per-tab page info locally
- `activeTab` — read the active tab's URL to key scans by domain
- `sidePanel` — open the side panel report from the popup
- `host_permissions` for `http`/`https` — required so the content script can run on any site
  you choose to inspect

## Develop

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

This runs `tsc -b` (type checking) then three Vite builds (popup/side panel, background, content)
into `dist/`.

## Load into Chrome

1. Run `npm run build`
2. Open `chrome://extensions`
3. Enable **Developer mode** (top-right toggle)
4. Click **Load unpacked**
5. Select the `apps/extension/dist` folder
6. Open any website and click the CookieMnstr icon

## Test

```bash
npm run test
```

## Backend contribution

Anonymous scan sharing is **off by default**.

1. Set `VITE_API_BASE_URL` in `apps/extension/.env` (default `http://localhost:5433`).
2. In the popup or side panel, enable **Contribute anonymous scans**.
3. After each scan, the extension POSTs a sanitized payload to `/api/scans`.

Upload status is shown as **Not shared**, **Uploading**, **Shared**, or **Failed**. Failed uploads retry up to two times and never block the local scan.

Uploaded data includes domain, timestamp, extension version, cookie counts/categories, cookie metadata (no values), trackers, policy links, banner findings, score breakdown, and warnings. Cookie values, tokens, credentials, form contents, and browsing history are stripped before upload.

## Limitations

- Trackers are matched against a static hostname signature list (`src/data/trackerSignatures.ts`) — it does not catch every tracker.
- Cookie categorization is name-pattern based (`src/data/cookiePatterns.ts`) — unrecognized cookies are labeled `unknown`, not silently miscategorized.
- The score is a placeholder-quality heuristic until it's validated against real sites; see `src/lib/scoring.ts`.
- Scan contribution to the backend is opt-in and best-effort; it never blocks the local scan if the backend is unreachable. See **Backend contribution** above.
