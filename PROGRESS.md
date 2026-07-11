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

## Step 3: Automatic scan indicator + tracker detection — DONE

**Automatic scan indicator:** the content script already scans every page on load — that part
was already automatic. "Pops up" as literally an auto-opened popup/side panel is not something
Chrome allows: `chrome.action.openPopup()` / `chrome.sidePanel.open()` both require a user
gesture, so a background listener firing on page load cannot open either one (this is a
platform anti-annoyance restriction, not a missing feature). The closest fully-automatic,
gesture-free equivalent — and what real extensions like this use — is a toolbar badge:
`background/serviceWorker.ts` now sets the badge text to the letter grade and colors it
per-grade (`updateBadgeForTab`) the instant a scan finishes for the tab that produced it, so
the result is visible at a glance without any click.

**Tracker detection**, rebuilt around a real signature database and multiple detection surfaces:

- `types/trackers.ts`: 6 categories (`analytics`, `advertising`, `session_recording`,
  `customer_support`, `social`, `tag_management`), `TrackerSignature` (id, provider, category,
  domainPatterns, optional scriptPatterns, riskLevel, description), `DetectedTracker` (id,
  provider, category, riskLevel, matchedUrl, detectionMethod, detectedAt).
- `data/trackerSignatures.ts`: 34 signatures across all 6 categories (Google Analytics, Mixpanel,
  Amplitude, Adobe Analytics, Matomo, Heap, Snowplow; Meta/TikTok/Google/Microsoft/LinkedIn/X/
  Pinterest ads; Hotjar/FullStory/Clarity/Mouseflow/Lucky Orange/Smartlook; Intercom/Zendesk/
  Drift/Crisp/Tawk.to; Facebook/X/LinkedIn/Pinterest/Instagram widgets; GTM/Adobe Launch/
  Tealium/Segment) plus `matchTrackerSignatureByDomain` and `matchTrackerSignatureByScript`.
- `content/detectTrackers.ts`: scans `script[src]`, `iframe[src]`, `img[src]` (image beacons),
  and `link[rel~=preload/prefetch/dns-prefetch/preconnect][href]`, plus inline `<script>` text
  content against `scriptPatterns` (catches `fbq(...)`, `dataLayer.push(...)`, etc. even with no
  external request). A `MutationObserver` re-scans newly inserted nodes of both kinds. Findings
  are deduplicated by tracker id via an exported, independently-tested `dedupeTrackers`.
- `components/TrackerList.tsx` / `SidePanel.tsx` Trackers tab: each row says "detected on page"
  with the detection method and a risk-level badge — never a claim about data actually sent.
  Added the required summary row (total / analytics / advertising / session-recording /
  high-risk counts).
- `lib/scoring.ts`: updated for the renamed `provider` field (was `name`).

**Verified:** `tsc -b` clean, `vitest run` 31/31 passing (13 new: signature-database shape,
domain matching, script-pattern matching, dedup, and DOM-surface detection via jsdom), full
`npm run build` still produces the same 4 MV3 bundles.

**Commands:** same as Step 2 (`npm run test`, `npx tsc -b`, `npm run build`).

**Limitations:** signature list (34 providers) is illustrative, not exhaustive — an unlisted
tracker won't be flagged; script-pattern matching is regex-based and can miss obfuscated/
minified loaders that don't call the expected global function by name.

## Step 4: Fixed popup/side panel not auto-updating — DONE

User report: "it says no report and I have to click rescan for it to show up... and once I move
to a new website the rescan doesn't update either unless I restart the extension." Root causes:

1. `Popup.tsx` never listened for the background's `SCAN_RESULT_UPDATED` broadcast — it fetched
   once on mount and just sat there, so opening it before the automatic on-load scan finished
   left it stuck on "No scan available yet" forever.
2. `SidePanel.tsx` *did* have that listener, but it was registered inside a `useEffect(..., [])`
   whose closure captured `domain` from the initial render (`null`) — `message.domain === domain`
   was comparing against `null` forever, so the listener silently never matched and never fired.
3. Neither component re-detected the active tab changing. The side panel in particular stays
   open across navigation (unlike the popup, which fully remounts each time), so it kept showing
   the previous site's report until manually rescanned or the extension was reloaded.

Fix: extracted the shared logic into `lib/useActiveScan.ts`, used by both `Popup.tsx` and
`SidePanel.tsx`. It listens to `chrome.tabs.onActivated`/`onUpdated` to re-derive the active
tab's domain (fixing #3), re-subscribes the `SCAN_RESULT_UPDATED` listener every time `domain`
changes so it never closes over a stale value (fixing #2), and — if `GET_SCAN_RESULT` comes back
empty — automatically falls back to `REQUEST_RESCAN` instead of leaving the UI dead-ended
(fixing #1, including the very first open on a page that's still mid-scan).

**Verified:** `tsc -b` clean, `vitest run` 31/31 still passing, `npm run build` unchanged output.

**Limitations:** `chrome.tabs.onUpdated` fires for every tab, not just the active one, so
`useActiveScan` re-queries the active tab on each event; harmless but slightly redundant with
many background tabs open.

## Step 5: Policy/terms/cookie-policy link discovery — DONE

Reworked policy detection around 4 output groups instead of one flat "best link":

- `types/policies.ts`: `PolicyLinkKind` narrowed to `privacy_policy | terms | cookie_policy |
  privacy_choices` (the 4 groups the spec asks for); `PolicyCandidate` gained a `reason: string`
  field (human-readable detection reason) alongside url/text/kind/score/sameOrigin/inFooter;
  `DiscoveredPolicy` is now `{ privacyPolicy, terms, cookiePolicy, privacyChoices }`, each a
  `PolicyGroup` (`{ best, candidates }`).
- `content/detectPolicies.ts`: per-kind rule table (exact-phrase / loose-phrase / URL-pattern
  weights) covering all 11 requested phrases (Privacy, Privacy Policy, Terms, Terms of Service,
  Cookie Policy, Legal, Data Policy, Your Privacy Choices, Do Not Sell, CCPA, GDPR). Terms-only
  matches use a deliberately lower weight tier than privacy/cookie/choices, per spec. Same-origin
  and footer bonuses apply universally. `javascript:`/`mailto:`/`tel:`/bare `#` hrefs are
  rejected before scoring. A bare "Legal" link is a weak fallback that only fires when no
  stronger rule matched that anchor. Added `observePolicyLinks` (MutationObserver) so links
  inserted after initial load are picked up — wired into `contentScript.ts` alongside the
  existing tracker observer.
- `lib/scoring.ts`: `scoreTransparency` now reads `policy.privacyPolicy.best` instead of the old
  flat `policy.best`.
- `sidepanel/SidePanel.tsx`: Policy tab now renders all 4 groups, each showing URL, link text,
  confidence score, and detection reason, with **Copy URL** (clipboard) and **Open policy**
  (new tab) buttons; a group with nothing found says so explicitly instead of being blank.
- Fetching/analyzing the policy content itself was intentionally left alone — this pass only
  discovers and ranks candidate links.

**Verified:** `tsc -b` clean, `vitest run` 44/44 passing (13 new: exact/loose/URL scoring,
relative-URL resolution, multi-kind grouping, same-origin/footer bonus ordering, external-domain
links still being found (just lower-scored), terms-vs-privacy weight ordering, javascript:/#
rejection, no-policy-found, CCPA/GDPR/Do-Not-Sell phrasing, reason-string content, and the
dynamic-link `MutationObserver` firing/not-firing correctly), full `npm run build` unchanged.

**Limitations:** phrase/URL matching is still pattern-based, not a real NLP understanding of the
page — a policy link with unusual wording and no recognizable URL segment won't be found;
"Legal" as a fallback signal is intentionally weak and can be wrong (e.g. a page whose only
"Legal" link is a trademark notice, not a privacy policy).

## Step 6: Consent-banner analyzer — DONE

Observational only, never a legal-compliance claim — every warning is phrased as "detected on
page," and no button is ever auto-clicked.

- `types/scans.ts`: replaced the old flat `ConsentBannerSignal` with `ConsentBannerAction`
  (type + label — accept_all/reject_all/manage_preferences/close/save_choices) and
  `ConsentBannerWarning` (type, severity, explanation, evidence, confidence — all 5 required
  fields, evidence and confidence now genuinely independent instead of description doing double
  duty). `ConsentBannerFinding` is now `{ detected, actions, warnings }`.
- `content/detectConsentBanner.ts`: banner candidates are now scored (known CMP id/class
  patterns like OneTrust/Cookiebot/Didomi/Osano, `role="dialog"`/`alertdialog`, fixed/sticky
  positioning, and text keywords each contribute), not just "first div whose text matches" —
  picks the highest-scoring visible element. Actions now include Close and Save choices, not
  just Accept/Reject/Manage. Added `manipulative_wording` detection (implied-consent-by-browsing
  phrasing, uncheck-to-opt-out double negatives, "clicking anywhere counts as accept").
  `no_visible_reject`/`reject_requires_more_steps` now check actual visibility of the reject
  button (walking the ancestor chain for computed style), not just its presence in the DOM — a
  reject button hidden inside a collapsed preferences panel now correctly still triggers the
  warning.
- **Bug found while writing tests, fixed:** the visibility check used
  `Number(style.opacity) === 0` to detect fully-transparent elements. `Number('') === 0` is
  `true` in JS, and jsdom (unlike real Chrome) computes unset opacity as `''`, not `'1'` — so
  every element with no explicit opacity registered as invisible. Real Chrome doesn't hit this
  (it always returns `'1'`), but it made the analyzer untestable and was a latent correctness
  bug for any hypothetical CSS setup relying on opacity inheritance. Fixed to only treat opacity
  as 0 when it's actually a parseable numeric string, not empty.
- `lib/scoring.ts`: `scoreConsentBanner` now reads `finding.warnings` directly (each warning
  already carries its own severity/evidence/confidence — no more re-deriving confidence from
  severity).
- `sidepanel/SidePanel.tsx`: Warnings tab now shows a dedicated consent-banner section (detected
  actions as chips, then each warning with its own severity/evidence/confidence) above the
  existing aggregate score-deduction list.
- Added `apps/extension/dev/fixtures/consent-banners.html` — a standalone page (no build step)
  with a toggle between a balanced banner (equal Accept/Reject, no preselection, plain wording)
  and an intentionally manipulative one (prominent Accept, Reject buried behind a collapsed
  "manage preferences" panel, preselected marketing checkbox, implied-consent-by-browsing
  wording, near-fullscreen overlay), plus an unrelated button outside both banners to visually
  confirm it's ignored.

**Verified:** `tsc -b` clean, `vitest run` 57/57 passing (13 new: dialog-role detection,
known-selector detection, no_visible_reject, reject-hidden-behind-collapsed-panel, accept
visually prominent, preselected checkboxes, blocks_page_access, both manipulative-wording
patterns, ignoring buttons outside the banner, and a check that no button is ever clicked), full
`npm run build` unchanged.

**Limitations:** manipulative-wording detection is a small curated pattern list, not real
language understanding — unusual phrasing that isn't in the list won't be flagged, and the tool
never asserts a page *is* non-compliant, only that a pattern was observed.

## Step 7: Fixed inconsistent policy-link detection — DONE

User report: policy detection "worked before" but now often says nothing was found even when a
privacy/terms link clearly exists at the bottom of the page, except it seemed to reliably work
on Apple's site. Rather than guess, wrote a throwaway test sweeping ~12 realistic footer HTML
patterns through `discoverPolicies` — most passed, but two concrete, common real-world patterns
failed:

1. **Icon-only links.** `<a href="/privacy" aria-label="Privacy Policy"><svg/></a>` has empty
   `textContent`, so the old code's `if (!text) return []` silently skipped it — no fallback to
   `aria-label`/`title`. Apple's footer happens to use plain text links, which is likely why it
   "worked" while sites using icon+aria-label patterns didn't.
2. **Wording outside the literal word "terms".** Amazon-style "Conditions of Use" (and "User
   Agreement", "Legal Terms") never matched the `terms` rule, which only looked for the
   substring "terms".

Fixed both (`content/detectPolicies.ts`): `labelFor(anchor)` now falls back to `aria-label` then
`title` when there's no visible text, with whitespace collapsed consistently either way; the
`terms` rule's exact/loose phrases and URL pattern were widened to cover the additional wording.
Also widened footer detection to match `[class*="footer" i]`/`[id*="footer" i]` containers, not
just the semantic `<footer>` tag (many sites don't use it), and wrapped the per-anchor scoring
in `discoverPolicies` in a try/catch so one malformed anchor can't silently abort discovery for
the rest of the page.

**Also found and fixed a related, more severe bug while investigating:** in
`content/contentScript.ts`, `sendScanResult()` called the tracker/policy/consent-banner
detectors inline with no isolation — if *any one* threw on some page's unusual DOM, the whole
`CONTENT_SCAN_RESULT` message never got built or sent, meaning **all three** would appear empty
for that page, not just the one that failed. This is a strong candidate for the "inconsistent
across sites" experience, since different real-world pages exercise wildly different DOM edge
cases. Added a `safely(label, fallback, fn)` wrapper so each detector now fails independently
(logged to the page's console, not swallowed silently) instead of taking the other two down
with it.

**Verified:** `tsc -b` clean, `vitest run` 62/62 passing (4 new regression tests: aria-label
fallback, title-attribute fallback, "Conditions of Use" wording, and non-`<footer>` container
detection), full `npm run build` unchanged.

**Limitations:** this closes the two concrete gaps found, plus the isolation bug — it's not a
guarantee every possible real-world markup pattern is covered, since policy detection is still
pattern-based rather than a real understanding of page content.

## Step 8: Forbes.com still showed nothing — Shadow DOM — DONE

User reported Forbes' footer ("Terms of Service / Privacy Statement / Cookie Preferences") still
wasn't detected after Step 7's fixes, even though both phrases should have matched the existing
loose patterns (`/terms/i`, `/privacy/i` — no exact-phrase-list dependency). That strongly
suggested the anchors were never reaching `discoverPolicies` at all, not a scoring problem.

Verified in jsdom: `document.querySelectorAll('a[href]')` does not pierce Shadow DOM — an anchor
placed inside `element.attachShadow({mode:'open'})` is invisible to a plain query from an
ancestor outside the shadow root. Many sites (especially ones with ad-tech/consent-management
widgets or web-component design systems) render exactly this kind of footer/legal content inside
a shadow root, which would explain consistent failure on some sites and not others regardless of
wording.

Fixed in `content/detectPolicies.ts`: replaced the flat `root.querySelectorAll('a[href]')` call
with a recursive `collectAnchors(root)` that also descends into every *open* shadow root it
finds (`element.shadowRoot`), at any depth. `observePolicyLinks`'s dynamic-link check was updated
the same way. Closed shadow roots remain unreachable — that's a hard platform limitation, not a
bug, and is documented as such.

**Also fixed two unrelated but build-blocking bugs found while getting the suite green** (from
a concurrent edit, not this task, but they blocked `tsc -b`/`vitest run`/`npm run build`, so
fixed to unblock verification):
- `background/serviceWorker.ts` had a duplicate `classifyCookieName` import and a missing `}`
  that merged `maybeUploadScan`'s body into the next top-level `const`, breaking the whole file.
- `tests/api.test.ts` and `tests/uploadPayload.test.ts` still used the pre-Step-5/6 flat
  `policy: { best, candidates }` and `consentBanner: { signals }` shapes (and a `CookieMetadata`
  fixture missing the newer `purpose` field), left over from before those types were reworked.
  Updated the fixtures to the current shapes.

**Verified:** `tsc -b` clean, `vitest run` 66/66 passing (1 new test: proves a plain
`querySelectorAll` on the test root finds zero links while `discoverPolicies` correctly finds
the one inside the shadow root), full `npm run build` unchanged (4 MV3 bundles).

**Limitations:** closed shadow roots (`{mode: 'closed'}`) are intentionally unreachable from
outside JS — there is no workaround, by design of the web platform. Content living inside a
cross-origin iframe is a separate, still-open gap (the manifest's content script currently only
runs in the top-level frame); not addressed in this pass.

## Step 9: AI-powered privacy-policy analysis — DONE

Wired the extension up to the backend's existing scrape-and-analyze pipeline
(`POST /api/policies/analyze`, which the backend already implements: fetches the policy HTML
server-side with SSRF protections, extracts readable text, and has an LLM extract structured
disclosures — never a score). Added as an expanded section under the **Privacy policy** card
specifically (not the other 3 policy-group cards), triggered on demand:

- `types/policyAnalysis.ts`: TS mirror of the backend's `StructuredPolicyAnalysis` — 5 sections
  (data collected, data usage, data sharing, user rights, other), ~23 individual claims, each a
  `{ value: 'true'|'false'|'unclear'|'not_mentioned', evidence, confidence }`.
- `lib/api.ts`: added `analyzePolicy(domain, policyUrl)` — POSTs to `/api/policies/analyze`.
- `lib/policyFlags.ts`: new pure function comparing the AI's structured claims against what the
  extension actually observed on the page (trackers, cookie retention) to produce neutral
  "possible disclosure gap" flags — e.g. an advertising tracker detected but the policy doesn't
  clearly confirm sharing with advertisers. Also surfaces a few notable disclosures straight
  from the policy text regardless of observed behavior (sale of data, AI/model-training use,
  missing opt-out, no children's-data mention). Unit tested in isolation (9 tests) — it's pure
  data-in/data-out, no DOM or network dependency.
- `sidepanel/SidePanel.tsx`: the Privacy Policy card now has an "Analyze with AI" button
  (idle → loading → error-with-retry → done states). Once done it shows: derived flags as amber
  callouts, a 6-field highlight grid (advertising sharing, sale of data, analytics, AI/model
  training, deletion right, retention clarity) with color-coded Yes/No/Unclear/Not-mentioned
  badges, and a "Show full breakdown" toggle revealing all 5 categories/~23 claims with evidence
  shown on hover. Kept collapsed by default so the Policy tab isn't overwhelming.

**Verified:** `tsc -b` clean, `vitest run` 75/75 passing (9 new for `derivePolicyFlags`), full
`npm run build` unchanged (still 4 MV3 bundles). Requires the backend running with
`OPENROUTER_API_KEY` set — the button surfaces the backend's error message directly (e.g. "not
configured") with a Retry action rather than failing silently.

**Limitations:** analysis requires the backend to be reachable and configured — this feature
does nothing for a fully offline/backend-less setup, unlike cookie/tracker/consent-banner
detection which are all local-only. The 5-category schema is fixed; it won't surface something
outside those ~23 predefined questions. Flags are still pattern/rule-based comparisons, not a
legal judgment.

## Step 10: Fixed uncaught "Extension context invalidated" + AI analysis on all 4 cards

Two issues reported together:

1. Console showed `Uncaught Error: Extension context invalidated` thrown from inside a
   `MutationObserver` callback in `content.js`. This happens whenever the extension is
   reloaded/updated (e.g. during development via chrome://extensions) while a content script
   instance is still attached to an already-open tab — every `chrome.runtime.*` call from that
   orphaned instance then throws, since its messaging channel to the (new) background no longer
   exists. Fixed in `content/contentScript.ts`: added `safeSendMessage()`, which checks
   `chrome.runtime?.id` before sending and wraps the actual call in try/catch; on either failure
   it disconnects the tracker/policy `MutationObserver`s instead of leaving them running forever
   and erroring on every future DOM mutation. (The separate `service-worker.js:5 ... pushly cdn
   script` error in the same console output is from the page's own third-party push-notification
   widget failing to load — not this extension's code.)
2. "Analyze with AI" was previously only wired up under the Privacy Policy card.
   `sidepanel/SidePanel.tsx`'s `PolicyPanel` now passes the same `aiAnalysis` prop to all 4
   policy-group cards (Privacy Policy, Cookie Policy, Privacy Choices, Terms) — same backend
   call, same flag-derivation, same expandable breakdown, just available everywhere a link was
   found.

Also confirmed `OPENROUTER_API_KEY` already matches between the root `.env` and `backend/.env`
(both point at the same key) — no sync was needed there.

**Verified:** `tsc -b` clean, `vitest run` 75/75 still passing, full `npm run build` unchanged.

**Note for the user:** the invalidated-context error only affects tabs that were already open
*before* the extension was reloaded — reload those tabs (or the extension will pick them up
fresh on next navigation) rather than expecting the fix to retroactively silence an already-
orphaned instance mid-session.

## Step 11: Full-page policy analysis tab + minor cleanup — DONE

"Show full breakdown" should be able to open in a new tab, and mid-turn feedback: it should
cover all 4 policy types there (not just Privacy Policy), and the "children/minors not
mentioned" flag was noise — removed.

- Removed the `children_not_mentioned` flag from `lib/policyFlags.ts` entirely (was low-value —
  most policies simply don't mention this and it added noise rather than signal).
- Extracted the previously side-panel-only rendering pieces into shared, reusable components so
  the same analysis UI can appear in two places without duplication:
  - `components/PolicyAnalysisDetails.tsx`: `ValueBadge`, `PolicyFlagsList`,
    `PolicyHighlightsGrid`, `PolicyFullBreakdown` — pure presentation, no fetching.
  - `components/PolicyAiAnalysis.tsx`: the stateful idle/loading/error/done fetch-and-render
    component (previously defined inline in `SidePanel.tsx`), now takes a `defaultExpanded` prop
    and an optional `onOpenInNewTab` callback so it can render either compact-and-collapsible
    (side panel) or always-expanded with no new-tab link (the dedicated page, since you're
    already there).
- New `analysis.html` + `src/analysis/AnalysisPage.tsx`: a full extension tab (opened via
  `chrome.tabs.create` — needs no extra manifest permission) that reads `domain` and a JSON
  array of `{label, url}` for every policy group that had a link from the URL query string, then
  renders one `PolicyAiAnalysis` section per group, each independently triggerable. It fetches
  the tab's cached scan (`GET_SCAN_RESULT` for that domain) on mount to get the same
  trackers/cookie data the side panel uses for flag derivation, since the new tab has no direct
  access to the original page's DOM.
- `SidePanel.tsx`'s `PolicyPanel` now builds the full `{label, url}` list across all 4 groups
  and passes one shared `onOpenInNewTab` callback to every card — clicking it from *any* card
  (Privacy Policy, Cookie Policy, Privacy Choices, or Terms) opens the same all-4-at-once page.
  Registered `analysis.html` as a third input alongside popup/sidepanel in `vite.config.ts`.

**Verified:** `tsc -b` clean, `vitest run` 75/75 passing, full `npm run build` now produces
`analysis.html` + its bundle alongside the existing popup/sidepanel/background/content outputs.

**Limitations:** the new tab's flag derivation uses whatever scan is currently cached for that
domain (from the last time the side panel scanned it) — if no scan has run yet for that domain,
flags will be based on empty tracker/cookie data until one exists.

## Step 12: Cache completed policy analyses so "open in new tab" doesn't require re-clicking

Previously, clicking "Open in new tab" opened `analysis.html` with every section starting fresh
at "idle," even if the side panel had already run the analysis for that exact link — the user
had to click "Analyze with AI" again for each section.

Added a session-scoped cache keyed by policy URL (`lib/storage.ts`:
`saveCachedPolicyAnalysis`/`getCachedPolicyAnalysis`, using `chrome.storage.session` like the
existing per-tab page-info cache). `components/PolicyAiAnalysis.tsx` — the one component shared
by both the side panel and the new-tab page — now:

- Checks the cache for its `policyUrl` on mount (new transient `checking` status, renders
  nothing while it resolves — normally a single tick) and jumps straight to the `done` view if
  found, instead of always starting at `idle`.
- Writes to the cache immediately after a successful analysis.

Net effect: since both surfaces render the *same* component keyed by the *same* `policyUrl`,
running "Analyze with AI" once in the side panel means the new tab shows that result instantly
when opened — no re-click, no re-wait. Also added a small "Re-analyze" button next to "Show full
breakdown" so caching doesn't trap the user on a stale result if the policy actually changes
later in the session.

**Verified:** `tsc -b` clean, `vitest run` 75/75 passing, full `npm run build` unchanged (still
produces `analysis.html` + bundles).

**Limitations:** cache is session-scoped (`chrome.storage.session`) — it clears when the browser
closes, and is not shared across different browser profiles/windows using separate storage
partitions if that ever applies. A policy that changes mid-session won't be picked up
automatically; use "Re-analyze" for that.

## Step 13: AI-generated purpose for unrecognized cookies — DONE

For a cookie the local pattern list (`data/cookiePatterns.ts`) can't classify (`category ===
'unknown'`), the Purpose column now automatically asks an LLM for a one-sentence guess based on
the cookie's *name only* (never its value), showing a small pulsing loading bar while it's in
flight.

**Backend:**
- `app/services/openrouter.py`: new `explain_cookie_purpose(name, domain=None)` — a separate,
  much smaller/cheaper prompt than the policy-analysis one (single sentence, under 140 chars,
  hedges with "likely"/"appears to" for ambiguous names), with its own in-memory cache keyed by
  cookie name (`get_cached_cookie_purpose`/`cache_cookie_purpose`/`clear_cookie_purpose_cache`),
  mirroring the existing content-hash cache pattern for policy analysis.
- `app/schemas/cookie_explanation.py` + `app/routes/cookies.py`: new `POST /api/cookies/explain`
  (`{name, domain}` → `{name, purpose, cached}`), registered in `main.py`.
- 8 new backend tests (`tests/test_cookie_explanation.py`): API-key requirement, successful
  explanation + cache write, second call skipping the HTTP request via cache, unparseable/HTTP
  failure handling, and 3 route-level tests (success, blank-name rejection, error passthrough).
  Full suite: **98/98 passing**.

**Extension:**
- `lib/api.ts`: `explainCookie(name, domain?)` → `POST /api/cookies/explain`.
- `lib/storage.ts`: session-scoped cache keyed by cookie name
  (`saveCachedCookiePurpose`/`getCachedCookiePurpose`) so the same unrecognized cookie isn't
  re-explained every re-render or rescan within a session.
- `components/CookieTable.tsx`: new `CookiePurposeCell` — for `category !== 'unknown'` it just
  renders the existing rule-based purpose immediately (no network call, no delay). For
  `'unknown'`, it checks the cache first, then calls `explainCookie`, then caches the result; the
  loading state renders a small pulsing gray bar (`role="status"`) in place of the text. If the
  AI call fails, it silently keeps the original generic fallback text rather than showing an
  error in the middle of the table.

**Verified:** `tsc -b` clean, `vitest run` 75/75 passing (extension), `npm run build` unchanged,
backend `pytest` 98/98 passing.

**Limitations:** the model only ever sees the cookie *name* (and optionally the domain) — never
its value — so it's necessarily a guess, phrased with hedging language rather than certainty.
Like the policy analysis feature, this requires the backend running with `OPENROUTER_API_KEY`
configured; without it, unknown cookies simply keep their generic fallback text (the fetch fails
silently rather than showing a table full of error messages).
