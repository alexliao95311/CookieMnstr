# Progress

## Step: Chrome extension (apps/extension) — DONE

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
