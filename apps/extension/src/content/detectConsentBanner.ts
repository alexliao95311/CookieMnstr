import type { ConsentBannerFinding, ConsentBannerSignal } from '../types/scans'

const BANNER_KEYWORDS = /cookie|consent|accept all|reject all|manage preferences|save choices/i
const ACCEPT_KEYWORDS = /accept all|accept cookies|i agree|allow all/i
const REJECT_KEYWORDS = /reject all|decline|reject cookies|necessary only/i
const MANAGE_KEYWORDS = /manage preferences|customi[sz]e|cookie settings/i

function isVisible(el: Element): boolean {
  const style = window.getComputedStyle(el)
  if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) {
    return false
  }
  const rect = el.getBoundingClientRect()
  return rect.width > 0 && rect.height > 0
}

function findBannerElement(root: ParentNode): Element | null {
  const candidates = root.querySelectorAll('div, section, aside, dialog')
  for (const el of Array.from(candidates)) {
    const text = (el.textContent ?? '').trim()
    if (text.length === 0 || text.length > 4000) continue
    if (!BANNER_KEYWORDS.test(text)) continue
    if (!isVisible(el)) continue
    return el
  }
  return null
}

function buttonsIn(banner: Element): HTMLElement[] {
  return Array.from(banner.querySelectorAll<HTMLElement>('button, a[role="button"], [role="button"]'))
}

export function detectConsentBanner(root: ParentNode = document): ConsentBannerFinding {
  const banner = findBannerElement(root)
  if (!banner) {
    return { detected: false, signals: [] }
  }

  const signals: ConsentBannerSignal[] = []
  const buttons = buttonsIn(banner)
  const acceptButton = buttons.find((b) => ACCEPT_KEYWORDS.test(b.textContent ?? ''))
  const rejectButton = buttons.find((b) => REJECT_KEYWORDS.test(b.textContent ?? ''))
  const manageButton = buttons.find((b) => MANAGE_KEYWORDS.test(b.textContent ?? ''))

  if (acceptButton && !rejectButton) {
    signals.push({
      id: 'no_visible_reject',
      description: 'An accept button was found without a visible reject button',
      severity: 'high',
    })
  }

  if (acceptButton && !rejectButton && manageButton) {
    signals.push({
      id: 'reject_requires_more_steps',
      description: 'Rejecting requires navigating into a preferences panel while accepting is one click',
      severity: 'medium',
    })
  }

  if (acceptButton && rejectButton) {
    const acceptRect = acceptButton.getBoundingClientRect()
    const rejectRect = rejectButton.getBoundingClientRect()
    const acceptArea = acceptRect.width * acceptRect.height
    const rejectArea = rejectRect.width * rejectRect.height
    if (rejectArea > 0 && acceptArea > rejectArea * 1.5) {
      signals.push({
        id: 'accept_visually_prominent',
        description: 'The accept button is significantly more visually prominent than reject',
        severity: 'medium',
      })
    }
  }

  const preselected = banner.querySelectorAll<HTMLInputElement>('input[type="checkbox"]:checked')
  if (preselected.length > 0) {
    signals.push({
      id: 'preselected_nonessential',
      description: 'Nonessential categories appear preselected in the consent banner',
      severity: 'high',
    })
  }

  const bannerRect = banner.getBoundingClientRect()
  const coversViewport = bannerRect.width >= window.innerWidth * 0.8 && bannerRect.height >= window.innerHeight * 0.5
  if (coversViewport) {
    signals.push({
      id: 'blocks_page_access',
      description: 'The consent banner appears to block access to the page content',
      severity: 'high',
    })
  }

  return { detected: true, signals }
}
