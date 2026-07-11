# Progress

## Step 1: Chrome extension (apps/extension) — DONE

Most of this was already built in an earlier pass; this pass checked it against the spec and
closed the remaining gaps:

- Added `PAGE_INFO` message type; content script now sends the current page URL + title to the
  service worker on load, which stores it per-tab in `chrome.storage.session` (`lib/storage.ts`:
  `savePageInfoForTab` / `getPageInfoForTab`).
- Side panel rebuilt with real tab navigation: Overview, Cookies, Trackers, Policy, Warnings.
- Removed the unused `scripting` permission from `manifest.json` (content scripts are declared
  statically, so it was never needed).
- Rewrote `apps/extension/README.md` with install/build/load-unpacked instructions and a
  permissions rationale.

Already in place from the earlier pass (verified still correct): MV3 manifest, popup (domain,
grade/score, scan status, "open side panel" button), background service worker (cookie scan via
`chrome.cookies`, scoring, `chrome.storage.local` scan cache), content script (tracker/policy/
consent-banner detection), shared types for every inter-component message, Tailwind styling,
and a two-config Vite build (popup/side panel as a normal app; background + content as
standalone IIFE bundles, since MV3 content scripts/service workers can't be ES modules).

**Verified:** `tsc -b` clean, `vitest run` 19/19 passing, `npm run build` produces
`dist/{popup.html,sidepanel.html,background.js,content.js,manifest.json}`.

**Commands:**
```bash
cd apps/extension
npm install
npm run build
# chrome://extensions -> Developer mode -> Load unpacked -> apps/extension/dist
```

**Limitations:** tracker/cookie detection is signature/pattern-based (not exhaustive); scoring
is a first-pass heuristic; optional scan contribution to the backend is best-effort and never
blocks the local scan.

## Step 2: Cookie inspection for the active site — DONE

Reworked cookie handling into a dedicated, explicitly-typed pipeline:

- `types/cookies.ts`: `CookieMetadata` (name, domain, path, secure, httpOnly, sameSite, session,
  expirationDate, hostOnly, category — never a value), `CookieCounts` (total, session, persistent,
  over-30-days, over-1-year, secure, httpOnly, by-category), and `CookieScanResult`
  (`status: 'ok' | 'permission_denied' | 'error'` + cookies + counts + optional error message).
- `background/serviceWorker.ts`: `chrome.cookies.getAll` wrapped in a Promise that checks
  `chrome.runtime.lastError` (the callback API never throws), mapped to `CookieMetadata`, counted
  into `CookieCounts`. Failures are classified into `permission_denied` vs `error` instead of
  crashing the scan.
- `data/cookiePatterns.ts`: added the requested patterns (`_ga`, `_gid`, `_gat`, `_fbp`,
  `_gcl_au`, `session`, `csrf`, `auth`, `token`) alongside the existing specific rules — broad
  patterns are ordered last so specific analytics/advertising rules still win first.
- `sidepanel/SidePanel.tsx`: Cookies tab now renders a stats grid (all 8 required counts) plus
  the cookie table, with distinct loading / empty / permission-denied / error states driven by
  `CookieScanResult.status`.
- Manifest permissions unchanged at the minimum set: `cookies`, `storage`, `activeTab`,
  `sidePanel` (no `scripting`).
- Cookie values are never read (`CookieMetadata` has no value field) or sent anywhere —
  `POST /api/scans` submission remains opt-in and was not touched in this pass.

**Verified:** `tsc -b` clean, `vitest run` 20/20 passing (added a `COOKIE_INSECURE` scoring test
and pattern tests for the new cookie names), `npm run build` produces the same four MV3 bundles
as before.

**Commands:**
```bash
cd apps/extension
npm run test    # vitest
npx tsc -b      # type check
npm run build   # tsc -b + 3 vite builds -> dist/
```

**Limitations:** category rules are name-pattern based, so an unfamiliar cookie name falls back
to `unknown` rather than being guessed; `permission_denied` is largely defensive since `cookies`
is a manifest-declared (not runtime-requested) permission and is granted at install time.
