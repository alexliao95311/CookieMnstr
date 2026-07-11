import type { DiscoveredPolicy, PolicyCandidate, PolicyGroup, PolicyLinkKind } from '../types/policies'

interface KindRule {
  kind: PolicyLinkKind
  exactPhrases: string[]
  loosePhrases: RegExp[]
  urlPattern: RegExp
  exactWeight: number
  looseWeight: number
  urlWeight: number
}

// "Terms-only" links get a lower base weight than privacy/cookie/choices
// links, per spec — a terms-of-service page is a weaker transparency signal
// than an actual privacy policy.
const KIND_RULES: KindRule[] = [
  {
    kind: 'privacy_policy',
    exactPhrases: ['privacy policy', 'privacy', 'data policy'],
    loosePhrases: [/privacy/i, /data policy/i],
    urlPattern: /privacy-?policy|data-?policy/i,
    exactWeight: 50,
    looseWeight: 25,
    urlWeight: 40,
  },
  {
    kind: 'cookie_policy',
    exactPhrases: ['cookie policy', 'cookies policy', 'cookies'],
    loosePhrases: [/cookie/i],
    urlPattern: /cookie-?policy/i,
    exactWeight: 45,
    looseWeight: 20,
    urlWeight: 35,
  },
  {
    kind: 'privacy_choices',
    exactPhrases: [
      'your privacy choices',
      'do not sell',
      'do not sell my personal information',
      'do not sell or share my personal information',
      'ccpa',
      'gdpr',
    ],
    loosePhrases: [/do not sell/i, /privacy choices/i, /\bccpa\b/i, /\bgdpr\b/i],
    urlPattern: /do-?not-?sell|privacy-?choices|ccpa|gdpr/i,
    exactWeight: 45,
    looseWeight: 20,
    urlWeight: 35,
  },
  {
    kind: 'terms',
    exactPhrases: [
      'terms',
      'terms of service',
      'terms & conditions',
      'terms and conditions',
      'terms of use',
      'conditions of use',
      'user agreement',
      'legal terms',
    ],
    loosePhrases: [/terms/i, /conditions of use/i, /user agreement/i],
    urlPattern: /terms|conditions-?of-?use/i,
    exactWeight: 20,
    looseWeight: 10,
    urlWeight: 15,
  },
]

// A bare "Legal" link is a weak fallback signal for a privacy policy —
// only used when nothing else on the anchor matched a stronger rule.
const LEGAL_FALLBACK = { pattern: /legal/i, weight: 12 }

const SAME_ORIGIN_BONUS = 10
const FOOTER_BONUS = 10

function isRejectedHref(href: string): boolean {
  const trimmed = href.trim()
  if (!trimmed || trimmed === '#') return true
  return /^(javascript|mailto|tel):/i.test(trimmed)
}

function resolveHref(href: string): URL | null {
  try {
    const url = new URL(href, window.location.href)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    return url
  } catch {
    return null
  }
}

/** Falls back to aria-label/title when the anchor has no visible text (e.g.
 * an icon-only link) — otherwise those links are silently skipped. */
function labelFor(anchor: HTMLAnchorElement): string {
  const visibleText = anchor.textContent?.replace(/\s+/g, ' ').trim()
  if (visibleText) return visibleText
  const fallback = anchor.getAttribute('aria-label') ?? anchor.getAttribute('title') ?? ''
  return fallback.replace(/\s+/g, ' ').trim()
}

/** Not every site uses a semantic <footer> tag — fall back to common
 * class/id naming conventions for footer-like containers. */
function isInFooter(anchor: HTMLAnchorElement): boolean {
  return Boolean(
    anchor.closest('footer') ||
      anchor.closest('[class*="footer" i]') ||
      anchor.closest('[id*="footer" i]'),
  )
}

function scoreCandidatesForAnchor(anchor: HTMLAnchorElement): PolicyCandidate[] {
  const text = labelFor(anchor)
  const hrefAttr = anchor.getAttribute('href')
  if (!hrefAttr || !text || isRejectedHref(hrefAttr)) return []

  const resolved = resolveHref(hrefAttr)
  if (!resolved) return []

  const sameOrigin = resolved.origin === window.location.origin
  const inFooter = isInFooter(anchor)
  const bonus = (sameOrigin ? SAME_ORIGIN_BONUS : 0) + (inFooter ? FOOTER_BONUS : 0)
  const bonusReasons = [
    ...(sameOrigin ? ['same-origin link'] : []),
    ...(inFooter ? ['found in page footer'] : []),
  ]

  const normalizedText = text.toLowerCase()
  const results: PolicyCandidate[] = []

  for (const rule of KIND_RULES) {
    const exactMatch = rule.exactPhrases.includes(normalizedText)
    const looseMatch = !exactMatch && rule.loosePhrases.some((pattern) => pattern.test(text))
    const urlMatch = rule.urlPattern.test(resolved.href)
    if (!exactMatch && !looseMatch && !urlMatch) continue

    let score = bonus
    const reasons = [...bonusReasons]
    if (exactMatch) {
      score += rule.exactWeight
      reasons.unshift(`exact link text match for "${text}"`)
    } else if (looseMatch) {
      score += rule.looseWeight
      reasons.unshift(`link text mentions ${rule.kind.replace('_', ' ')}`)
    }
    if (urlMatch) {
      score += rule.urlWeight
      reasons.unshift('URL matches a known policy pattern')
    }

    results.push({
      url: resolved.toString(),
      text,
      kind: rule.kind,
      score,
      sameOrigin,
      inFooter,
      reason: reasons.join('; '),
    })
  }

  if (results.length === 0 && LEGAL_FALLBACK.pattern.test(text)) {
    results.push({
      url: resolved.toString(),
      text,
      kind: 'privacy_policy',
      score: LEGAL_FALLBACK.weight + bonus,
      sameOrigin,
      inFooter,
      reason: ['generic "legal" link (weak signal)', ...bonusReasons].join('; '),
    })
  }

  return results
}

function emptyGroup(): PolicyGroup {
  return { best: null, candidates: [] }
}

function toGroup(candidates: Map<string, PolicyCandidate>): PolicyGroup {
  const sorted = Array.from(candidates.values()).sort((a, b) => b.score - a.score)
  return { best: sorted[0] ?? null, candidates: sorted }
}

/** Regular querySelectorAll does not pierce shadow DOM boundaries, and many
 * modern sites render their footer/legal links (or the surrounding widget)
 * inside a web component's shadow root. Recurse into every *open* shadow
 * root we can find; closed shadow roots are unreachable by design and
 * there's no workaround for those. */
function collectAnchors(root: ParentNode): HTMLAnchorElement[] {
  const anchors: HTMLAnchorElement[] = Array.from(root.querySelectorAll<HTMLAnchorElement>('a[href]'))

  root.querySelectorAll<Element>('*').forEach((el) => {
    if (el.shadowRoot) {
      anchors.push(...collectAnchors(el.shadowRoot))
    }
  })

  return anchors
}

export function discoverPolicies(root: ParentNode = document): DiscoveredPolicy {
  const byKind: Record<PolicyLinkKind, Map<string, PolicyCandidate>> = {
    privacy_policy: new Map(),
    terms: new Map(),
    cookie_policy: new Map(),
    privacy_choices: new Map(),
  }

  collectAnchors(root).forEach((anchor) => {
    // One malformed anchor (e.g. an unusual href a browser API rejects)
    // must never abort discovery for the rest of the page.
    let candidates: PolicyCandidate[]
    try {
      candidates = scoreCandidatesForAnchor(anchor)
    } catch {
      return
    }
    for (const candidate of candidates) {
      const existing = byKind[candidate.kind].get(candidate.url)
      if (!existing || candidate.score > existing.score) {
        byKind[candidate.kind].set(candidate.url, candidate)
      }
    }
  })

  return {
    privacyPolicy: toGroup(byKind.privacy_policy),
    terms: toGroup(byKind.terms),
    cookiePolicy: toGroup(byKind.cookie_policy),
    privacyChoices: toGroup(byKind.privacy_choices),
  }
}

export function emptyDiscoveredPolicy(): DiscoveredPolicy {
  return {
    privacyPolicy: emptyGroup(),
    terms: emptyGroup(),
    cookiePolicy: emptyGroup(),
    privacyChoices: emptyGroup(),
  }
}

/** Re-runs discovery whenever anchors are added dynamically (e.g. a footer
 * rendered after initial page load by client-side JS, including inside a
 * web component that already had its shadow root attached). */
export function observePolicyLinks(onChange: () => void): () => void {
  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const node of Array.from(mutation.addedNodes)) {
        if (!(node instanceof Element)) continue
        if (node.matches('a[href]') || node.querySelector('a[href]') || collectAnchors(node).length > 0) {
          onChange()
          return
        }
      }
    }
  })

  observer.observe(document.documentElement, { childList: true, subtree: true })
  return () => observer.disconnect()
}
