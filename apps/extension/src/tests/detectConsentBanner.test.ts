import { afterEach, describe, expect, it } from 'vitest'
import { detectConsentBanner } from '../content/detectConsentBanner'

function mockRect(el: Element, width: number, height: number): void {
  el.getBoundingClientRect = () =>
    ({
      width,
      height,
      top: 0,
      left: 0,
      right: width,
      bottom: height,
      x: 0,
      y: 0,
      toJSON() {
        return this
      },
    }) as DOMRect
}

function mountFixture(html: string): HTMLDivElement {
  const container = document.createElement('div')
  container.innerHTML = html
  document.body.appendChild(container)
  return container
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('detectConsentBanner', () => {
  it('returns not-detected when no banner-like element exists', () => {
    mountFixture(`<button type="button">Subscribe</button>`)
    expect(detectConsentBanner()).toEqual({ detected: false, actions: [], warnings: [] })
  })

  it('detects a banner via a dialog role and identifies its actions', () => {
    mountFixture(`
      <div role="dialog" aria-label="Cookies">
        <p>We use cookies for essential functions and analytics.</p>
        <button type="button">Reject All</button>
        <button type="button">Manage Preferences</button>
        <button type="button">Accept All</button>
      </div>
    `)
    const result = detectConsentBanner()
    expect(result.detected).toBe(true)
    const types = result.actions.map((a) => a.type).sort()
    expect(types).toEqual(['accept_all', 'manage_preferences', 'reject_all'])
  })

  it('detects a banner via a known id/class convention without needing a dialog role', () => {
    mountFixture(`
      <div id="cookie-banner">
        <p>Cookie notice: we use cookies.</p>
        <button type="button">Accept</button>
      </div>
    `)
    expect(detectConsentBanner().detected).toBe(true)
  })

  it('flags no_visible_reject when only an accept action is present', () => {
    mountFixture(`
      <div role="dialog">
        <p>We use cookies.</p>
        <button type="button">Accept All</button>
      </div>
    `)
    const result = detectConsentBanner()
    const warning = result.warnings.find((w) => w.type === 'no_visible_reject')
    expect(warning).toBeDefined()
    expect(warning?.severity).toBe('high')
  })

  it('flags no_visible_reject and reject_requires_more_steps when reject is hidden behind a collapsed manage panel', () => {
    mountFixture(`
      <div role="dialog">
        <p>By continuing to browse this site, you agree to our use of cookies.</p>
        <button type="button" class="accept-btn">Accept All &amp; Continue</button>
        <button type="button">manage preferences</button>
        <div class="preferences-panel" style="display: none">
          <button type="button">Reject All</button>
        </div>
      </div>
    `)
    const result = detectConsentBanner()
    expect(result.warnings.some((w) => w.type === 'no_visible_reject')).toBe(true)
    expect(result.warnings.some((w) => w.type === 'reject_requires_more_steps')).toBe(true)
  })

  it('does not flag no_visible_reject when accept and reject are both visible', () => {
    const container = mountFixture(`
      <div role="dialog">
        <p>We use cookies.</p>
        <button type="button" id="reject">Reject All</button>
        <button type="button" id="accept">Accept All</button>
      </div>
    `)
    mockRect(container.querySelector('#accept')!, 100, 40)
    mockRect(container.querySelector('#reject')!, 100, 40)

    const result = detectConsentBanner()
    expect(result.warnings.some((w) => w.type === 'no_visible_reject')).toBe(false)
    expect(result.warnings.some((w) => w.type === 'accept_visually_prominent')).toBe(false)
  })

  it('flags accept_visually_prominent when the accept button is much larger than reject', () => {
    const container = mountFixture(`
      <div role="dialog">
        <p>We use cookies.</p>
        <button type="button" id="reject">Reject</button>
        <button type="button" id="accept">Accept All</button>
      </div>
    `)
    mockRect(container.querySelector('#accept')!, 300, 60)
    mockRect(container.querySelector('#reject')!, 60, 20)

    const result = detectConsentBanner()
    expect(result.warnings.some((w) => w.type === 'accept_visually_prominent')).toBe(true)
  })

  it('flags preselected_nonessential when checkboxes are checked by default', () => {
    mountFixture(`
      <div role="dialog">
        <p>Cookie preferences</p>
        <input type="checkbox" checked /> Marketing
        <input type="checkbox" /> Essential
        <button type="button">Accept All</button>
        <button type="button">Reject All</button>
      </div>
    `)
    const result = detectConsentBanner()
    const warning = result.warnings.find((w) => w.type === 'preselected_nonessential')
    expect(warning).toBeDefined()
    expect(warning?.evidence).toContain('1 checkbox')
  })

  it('flags blocks_page_access when the banner covers most of the viewport', () => {
    Object.defineProperty(window, 'innerWidth', { value: 1000, configurable: true })
    Object.defineProperty(window, 'innerHeight', { value: 800, configurable: true })

    const container = mountFixture(`<div role="dialog"><p>We use cookies.</p><button>Accept</button></div>`)
    mockRect(container.querySelector('[role="dialog"]')!, 1000, 800)

    const result = detectConsentBanner()
    expect(result.warnings.some((w) => w.type === 'blocks_page_access')).toBe(true)
  })

  it('flags manipulative_wording for implied-consent-by-browsing phrasing', () => {
    mountFixture(`
      <div role="dialog">
        <p>By continuing to browse this site, you agree to our use of cookies.</p>
        <button type="button">OK</button>
      </div>
    `)
    const result = detectConsentBanner()
    const warning = result.warnings.find((w) => w.type === 'manipulative_wording')
    expect(warning).toBeDefined()
    expect(warning?.confidence).toBe('low')
  })

  it('flags manipulative_wording for uncheck-to-opt-out double-negative wording', () => {
    mountFixture(`
      <div role="dialog">
        <p>Cookie preferences. Uncheck the box below to opt out of marketing cookies.</p>
        <input type="checkbox" checked />
        <button type="button">Accept All</button>
        <button type="button">Reject All</button>
      </div>
    `)
    const result = detectConsentBanner()
    expect(result.warnings.some((w) => w.type === 'manipulative_wording')).toBe(true)
  })

  it('ignores buttons that live outside the detected banner element', () => {
    mountFixture(`
      <button type="button">Reject All</button>
      <div role="dialog">
        <p>We use cookies.</p>
        <button type="button">Accept All</button>
      </div>
    `)
    const result = detectConsentBanner()
    // The stray "Reject All" button is outside the banner, so it must not
    // suppress the no_visible_reject warning nor appear in actions.
    expect(result.actions.some((a) => a.type === 'reject_all')).toBe(false)
    expect(result.warnings.some((w) => w.type === 'no_visible_reject')).toBe(true)
  })

  it('never clicks any button while analyzing the banner', () => {
    let clicked = false
    mountFixture(`
      <div role="dialog">
        <p>We use cookies.</p>
        <button type="button" id="accept">Accept All</button>
        <button type="button" id="reject">Reject All</button>
      </div>
    `)
    document.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => (clicked = true)))
    detectConsentBanner()
    expect(clicked).toBe(false)
  })
})
