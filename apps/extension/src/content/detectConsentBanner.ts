import type {
  ConsentBannerAction,
  ConsentBannerActionType,
  ConsentBannerFinding,
  ConsentBannerWarning,
} from '../types/scans'

const BANNER_TEXT_KEYWORDS = /cookie|consent|privacy|accept|reject|manage/i

// Substring/attribute selectors used by common consent-management platforms,
// plus generic id/class name conventions. Matching one of these is a strong
// signal, but not required — a plain, unbranded banner is still detected via
// text keywords plus overlay positioning or a dialog role.
const KNOWN_BANNER_SELECTORS = [
  '#onetrust-banner-sdk',
  '#onetrust-consent-sdk',
  '#CybotCookiebotDialog',
  '#didomi-host',
  '.didomi-popup-container',
  '.cc-window',
  '.qc-cmp2-container',
  '.osano-cm-window',
  '.truste_box_overlay',
  '[id*="cookie-banner" i]',
  '[class*="cookie-banner" i]',
  '[id*="cookie-consent" i]',
  '[class*="cookie-consent" i]',
  '[id*="cookieconsent" i]',
  '[class*="cookieconsent" i]',
  '[id*="consent-banner" i]',
  '[class*="consent-banner" i]',
  '[id*="gdpr" i]',
  '[class*="gdpr" i]',
]

const ACCEPT_KEYWORDS = /accept all|accept cookies|i agree|allow all|^accept$|^agree$/i
const REJECT_KEYWORDS = /reject all|decline|reject cookies|necessary only|^reject$|^decline$/i
const MANAGE_KEYWORDS = /manage preferences|customi[sz]e|cookie settings|manage cookies|^preferences$/i
const CLOSE_KEYWORDS = /^close$|^dismiss$|^x$/i
const SAVE_KEYWORDS = /save (choices|preferences|settings)|confirm (choices|preferences)/i

const MANIPULATIVE_PATTERNS: { pattern: RegExp; explanation: string }[] = [
  {
    pattern: /by (?:continuing|using|browsing|scrolling)[^.]{0,40}(?:this|our) site[^.]{0,40}you (?:agree|consent|accept)/i,
    explanation: 'Wording implies consent is given automatically by continuing to browse, without a clear action',
  },
  {
    pattern: /uncheck[^.]{0,30}to (?:opt.?out|disagree|decline)/i,
    explanation: 'Requires unchecking a pre-checked box to withhold consent (double-negative wording)',
  },
  {
    pattern: /clicking anywhere[^.]{0,40}(?:accept|agree|consent)/i,
    explanation: 'Treats any click on the page as acceptance rather than requiring an explicit choice',
  },
]

/** Walks up the ancestor chain checking computed style, so an element hidden
 * because a *parent* has display:none (e.g. a collapsed preferences panel)
 * is correctly treated as not visible, not just an element hidden directly. */
function isVisible(el: Element): boolean {
  let current: Element | null = el
  while (current) {
    const style = window.getComputedStyle(current)
    // An unset opacity computes to '' (not '1') in some environments (e.g.
    // jsdom) — only treat it as hidden when a numeric 0 was actually set.
    const isFullyTransparent = style.opacity !== '' && Number(style.opacity) === 0
    if (style.display === 'none' || style.visibility === 'hidden' || isFullyTransparent) {
      return false
    }
    current = current.parentElement
  }
  return true
}

function isOverlayPositioned(el: Element): boolean {
  const position = window.getComputedStyle(el).position
  return position === 'fixed' || position === 'sticky'
}

function hasDialogRole(el: Element): boolean {
  const role = el.getAttribute('role')
  return el.tagName.toLowerCase() === 'dialog' || role === 'dialog' || role === 'alertdialog'
}

function matchesKnownSelector(el: Element): boolean {
  return KNOWN_BANNER_SELECTORS.some((selector) => {
    try {
      return el.matches(selector)
    } catch {
      return false
    }
  })
}

function scoreBannerCandidate(el: Element): number {
  const text = (el.textContent ?? '').trim()
  if (text.length === 0 || text.length > 4000 || !isVisible(el)) return 0

  let score = 0
  if (matchesKnownSelector(el)) score += 50
  if (hasDialogRole(el)) score += 30
  if (isOverlayPositioned(el)) score += 20
  if (BANNER_TEXT_KEYWORDS.test(text)) score += 15
  return score
}

function findBannerElement(root: ParentNode): Element | null {
  const candidates: { element: Element; score: number }[] = []
  root
    .querySelectorAll('div, section, aside, dialog, [role="dialog"], [role="alertdialog"]')
    .forEach((el) => {
      const score = scoreBannerCandidate(el)
      if (score > 0) candidates.push({ element: el, score })
    })

  if (candidates.length === 0) return null
  candidates.sort((a, b) => b.score - a.score)
  return candidates[0].element
}

function buttonsIn(banner: Element): HTMLElement[] {
  return Array.from(
    banner.querySelectorAll<HTMLElement>(
      'button, a[role="button"], [role="button"], input[type="button"], input[type="submit"]',
    ),
  )
}

function labelFor(button: HTMLElement): string {
  return (button.textContent?.trim() || button.getAttribute('aria-label') || '').trim()
}

function findByLabel(buttons: HTMLElement[], pattern: RegExp): HTMLElement | undefined {
  return buttons.find((button) => pattern.test(labelFor(button)))
}

const ACTION_PATTERNS: [ConsentBannerActionType, RegExp][] = [
  ['accept_all', ACCEPT_KEYWORDS],
  ['reject_all', REJECT_KEYWORDS],
  ['manage_preferences', MANAGE_KEYWORDS],
  ['close', CLOSE_KEYWORDS],
  ['save_choices', SAVE_KEYWORDS],
]

function detectActions(buttons: HTMLElement[]): {
  actions: ConsentBannerAction[]
  byType: Partial<Record<ConsentBannerActionType, HTMLElement>>
} {
  const byType: Partial<Record<ConsentBannerActionType, HTMLElement>> = {}
  const actions: ConsentBannerAction[] = []

  for (const [type, pattern] of ACTION_PATTERNS) {
    const button = findByLabel(buttons, pattern)
    if (button) {
      byType[type] = button
      actions.push({ type, label: labelFor(button) || type })
    }
  }

  return { actions, byType }
}

function buildWarnings(
  banner: Element,
  byType: Partial<Record<ConsentBannerActionType, HTMLElement>>,
): ConsentBannerWarning[] {
  const warnings: ConsentBannerWarning[] = []
  const accept = byType.accept_all
  const reject = byType.reject_all
  const manage = byType.manage_preferences
  const rejectIsVisible = Boolean(reject && isVisible(reject))

  if (accept && !rejectIsVisible) {
    warnings.push({
      type: 'no_visible_reject',
      severity: 'high',
      explanation: 'An accept button was found without a visible reject button in the banner',
      evidence: reject
        ? `Found action "${labelFor(accept)}"; a reject action exists in the markup but is not currently visible`
        : `Found action "${labelFor(accept)}"; no reject/decline action was detected`,
      confidence: 'high',
    })

    if (manage) {
      warnings.push({
        type: 'reject_requires_more_steps',
        severity: 'medium',
        explanation: 'Rejecting appears to require opening a preferences panel while accepting is one click',
        evidence: `"${labelFor(manage)}" was the only visible path toward a reject-like option`,
        confidence: 'medium',
      })
    }
  }

  if (accept && reject && rejectIsVisible) {
    const acceptRect = accept.getBoundingClientRect()
    const rejectRect = reject.getBoundingClientRect()
    const acceptArea = acceptRect.width * acceptRect.height
    const rejectArea = rejectRect.width * rejectRect.height
    if (rejectArea > 0 && acceptArea > rejectArea * 1.5) {
      warnings.push({
        type: 'accept_visually_prominent',
        severity: 'medium',
        explanation: 'The accept button is visually much larger than the reject button',
        evidence: `Accept button area ~${Math.round(acceptArea)}px² vs reject ~${Math.round(rejectArea)}px²`,
        confidence: 'medium',
      })
    }
  }

  const preselected = banner.querySelectorAll<HTMLInputElement>('input[type="checkbox"]:checked')
  if (preselected.length > 0) {
    warnings.push({
      type: 'preselected_nonessential',
      severity: 'high',
      explanation: 'Nonessential categories appear preselected in the consent banner',
      evidence: `${preselected.length} checkbox(es) inside the banner are checked by default`,
      confidence: 'medium',
    })
  }

  const bannerRect = banner.getBoundingClientRect()
  const viewportArea = window.innerWidth * window.innerHeight
  const coversViewport = bannerRect.width >= window.innerWidth * 0.8 && bannerRect.height >= window.innerHeight * 0.5
  if (coversViewport && viewportArea > 0) {
    const coveragePercent = Math.round(((bannerRect.width * bannerRect.height) / viewportArea) * 100)
    warnings.push({
      type: 'blocks_page_access',
      severity: 'high',
      explanation: 'The consent banner appears to block access to the page content',
      evidence: `Banner covers roughly ${coveragePercent}% of the viewport`,
      confidence: 'medium',
    })
  }

  const bannerText = banner.textContent ?? ''
  for (const { pattern, explanation } of MANIPULATIVE_PATTERNS) {
    const match = bannerText.match(pattern)
    if (match) {
      warnings.push({
        type: 'manipulative_wording',
        severity: 'medium',
        explanation,
        evidence: `Matched wording: "${match[0].trim()}"`,
        confidence: 'low',
      })
    }
  }

  return warnings
}

export function detectConsentBanner(root: ParentNode = document): ConsentBannerFinding {
  const banner = findBannerElement(root)
  if (!banner) {
    return { detected: false, actions: [], warnings: [] }
  }

  const { actions, byType } = detectActions(buttonsIn(banner))
  const warnings = buildWarnings(banner, byType)

  return { detected: true, actions, warnings }
}
