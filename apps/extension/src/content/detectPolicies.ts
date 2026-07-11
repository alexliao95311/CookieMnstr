import type { DiscoveredPolicy, PolicyCandidate, PolicyLinkKind } from '../types/policies'

interface PolicyRule {
  kind: PolicyLinkKind
  textPattern: RegExp
  urlPattern: RegExp
}

const POLICY_RULES: PolicyRule[] = [
  { kind: 'privacy_policy', textPattern: /privacy policy/i, urlPattern: /privacy-?policy/i },
  { kind: 'cookie_policy', textPattern: /cookie policy/i, urlPattern: /cookie-?policy/i },
  { kind: 'do_not_sell', textPattern: /do not sell|your privacy choices/i, urlPattern: /do-?not-?sell|privacy-?choices/i },
  { kind: 'terms', textPattern: /terms of service|terms & conditions|terms and conditions/i, urlPattern: /terms/i },
  { kind: 'legal', textPattern: /legal/i, urlPattern: /legal/i },
  { kind: 'privacy_policy', textPattern: /privacy/i, urlPattern: /privacy/i },
]

function isInFooter(el: Element): boolean {
  return Boolean(el.closest('footer'))
}

function isSameOrigin(url: string): boolean {
  try {
    return new URL(url, window.location.href).origin === window.location.origin
  } catch {
    return false
  }
}

function scoreLink(anchor: HTMLAnchorElement): PolicyCandidate | null {
  const text = (anchor.textContent ?? '').trim()
  const href = anchor.getAttribute('href')
  if (!href || !text) return null

  for (const rule of POLICY_RULES) {
    const exactText = new RegExp(`^${rule.textPattern.source}$`, 'i').test(text)
    const looseText = rule.textPattern.test(text)
    const urlMatch = rule.urlPattern.test(href)
    if (!exactText && !looseText && !urlMatch) continue

    let score = 0
    if (exactText) score += 50
    else if (looseText) score += 25
    if (urlMatch) score += 40

    const sameOrigin = isSameOrigin(href)
    if (sameOrigin) score += 10

    const inFooter = isInFooter(anchor)
    if (inFooter) score += 10

    return {
      url: new URL(href, window.location.href).toString(),
      text,
      kind: rule.kind,
      score,
      sameOrigin,
      inFooter,
    }
  }
  return null
}

export function discoverPolicies(root: ParentNode = document): DiscoveredPolicy {
  const candidates = new Map<string, PolicyCandidate>()

  root.querySelectorAll<HTMLAnchorElement>('a[href]').forEach((anchor) => {
    const candidate = scoreLink(anchor)
    if (!candidate) return
    const existing = candidates.get(candidate.url)
    if (!existing || candidate.score > existing.score) {
      candidates.set(candidate.url, candidate)
    }
  })

  const sorted = Array.from(candidates.values()).sort((a, b) => b.score - a.score)
  return {
    best: sorted[0] ?? null,
    candidates: sorted,
  }
}
