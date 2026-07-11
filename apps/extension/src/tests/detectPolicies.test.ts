import { describe, expect, it, vi } from 'vitest'
import { discoverPolicies, emptyDiscoveredPolicy, observePolicyLinks } from '../content/detectPolicies'

function container(html: string): HTMLDivElement {
  const div = document.createElement('div')
  div.innerHTML = html
  return div
}

describe('discoverPolicies', () => {
  it('finds an exact "Privacy Policy" link and scores it highly', () => {
    const root = container(`<a href="/privacy-policy">Privacy Policy</a>`)
    const { privacyPolicy } = discoverPolicies(root)
    expect(privacyPolicy.best?.kind).toBe('privacy_policy')
    expect(privacyPolicy.best?.url).toBe('http://localhost:3000/privacy-policy')
    expect(privacyPolicy.best?.score).toBeGreaterThanOrEqual(90)
  })

  it('resolves relative URLs against the current page', () => {
    const root = container(`<a href="../legal/privacy">Privacy</a>`)
    const { privacyPolicy } = discoverPolicies(root)
    expect(privacyPolicy.best?.url.startsWith('http://localhost')).toBe(true)
  })

  it('groups multiple different policy types independently', () => {
    const root = container(`
      <a href="/privacy-policy">Privacy Policy</a>
      <a href="/terms-of-service">Terms of Service</a>
      <a href="/cookie-policy">Cookie Policy</a>
      <a href="/privacy-choices">Your Privacy Choices</a>
    `)
    const result = discoverPolicies(root)
    expect(result.privacyPolicy.best?.kind).toBe('privacy_policy')
    expect(result.terms.best?.kind).toBe('terms')
    expect(result.cookiePolicy.best?.kind).toBe('cookie_policy')
    expect(result.privacyChoices.best?.kind).toBe('privacy_choices')
  })

  it('picks the highest-scoring candidate when multiple links target the same kind', () => {
    const root = container(`
      <a href="https://example.com/legal">Legal</a>
      <footer><a href="/privacy-policy">Privacy Policy</a></footer>
    `)
    const { privacyPolicy } = discoverPolicies(root)
    expect(privacyPolicy.best?.url).toContain('/privacy-policy')
    expect(privacyPolicy.candidates.length).toBeGreaterThanOrEqual(2)
  })

  it('scores same-origin and footer links higher than an equivalent external, non-footer link', () => {
    const root = container(`
      <a href="https://legal.other-domain.com/privacy">Privacy</a>
      <footer><a href="/privacy">Privacy</a></footer>
    `)
    const { privacyPolicy } = discoverPolicies(root)
    const sameOriginFooter = privacyPolicy.candidates.find((c) => c.sameOrigin && c.inFooter)
    const external = privacyPolicy.candidates.find((c) => !c.sameOrigin)
    expect(sameOriginFooter).toBeDefined()
    expect(external).toBeDefined()
    expect(sameOriginFooter!.score).toBeGreaterThan(external!.score)
  })

  it('still finds an external legal-domain link, just with a lower score', () => {
    const root = container(`<a href="https://legal.a-cdn.com/privacy-policy">Privacy Policy</a>`)
    const { privacyPolicy } = discoverPolicies(root)
    expect(privacyPolicy.best?.sameOrigin).toBe(false)
    expect(privacyPolicy.best?.url).toBe('https://legal.a-cdn.com/privacy-policy')
  })

  it('scores a terms-only link lower than an equivalent privacy policy link', () => {
    const root = container(`<a href="/terms">Terms of Service</a>`)
    const { terms } = discoverPolicies(root)
    const privacyRoot = container(`<a href="/privacy-policy">Privacy Policy</a>`)
    const { privacyPolicy } = discoverPolicies(privacyRoot)
    expect(terms.best?.score).toBeLessThan(privacyPolicy.best!.score)
  })

  it('rejects javascript: links and bare "#" anchors', () => {
    const root = container(`
      <a href="javascript:void(0)">Privacy Policy</a>
      <a href="#">Terms</a>
    `)
    const result = discoverPolicies(root)
    expect(result.privacyPolicy.best).toBeNull()
    expect(result.terms.best).toBeNull()
  })

  it('returns all-empty groups when no policy link exists', () => {
    const root = container(`<a href="/about">About us</a><a href="/contact">Contact</a>`)
    expect(discoverPolicies(root)).toEqual(emptyDiscoveredPolicy())
  })

  it('matches CCPA/GDPR and Do Not Sell phrasing as privacy choices', () => {
    const root = container(`
      <a href="/opt-out">Do Not Sell My Personal Information</a>
      <a href="/ccpa-rights">CCPA</a>
    `)
    const { privacyChoices } = discoverPolicies(root)
    expect(privacyChoices.best).not.toBeNull()
    expect(privacyChoices.candidates.length).toBeGreaterThanOrEqual(1)
  })

  it('records link text, type, confidence score, and a detection reason', () => {
    const root = container(`<footer><a href="/privacy-policy">Privacy Policy</a></footer>`)
    const candidate = discoverPolicies(root).privacyPolicy.best
    expect(candidate).toMatchObject({
      text: 'Privacy Policy',
      kind: 'privacy_policy',
    })
    expect(typeof candidate?.score).toBe('number')
    expect(candidate?.reason).toContain('footer')
  })

  it('falls back to aria-label when an icon-only link has no visible text', () => {
    const root = container(`<footer><a href="/privacy" aria-label="Privacy Policy"><svg></svg></a></footer>`)
    const { privacyPolicy } = discoverPolicies(root)
    expect(privacyPolicy.best?.text).toBe('Privacy Policy')
  })

  it('falls back to the title attribute when there is no text or aria-label', () => {
    const root = container(`<a href="/privacy-policy" title="Privacy Policy"><img /></a>`)
    const { privacyPolicy } = discoverPolicies(root)
    expect(privacyPolicy.best).not.toBeNull()
  })

  it('recognizes real-world terms wording beyond the literal word "terms"', () => {
    const root = container(`<footer><a href="/gp/help/customer/display.html">Conditions of Use</a></footer>`)
    const { terms } = discoverPolicies(root)
    expect(terms.best).not.toBeNull()
  })

  it('finds links rendered inside an open shadow root (e.g. a web-component footer)', () => {
    const root = container('')
    const host = document.createElement('div')
    root.appendChild(host)
    const shadow = host.attachShadow({ mode: 'open' })
    shadow.innerHTML = `<footer><a href="/privacy-policy">Privacy Policy</a></footer>`

    // A plain querySelectorAll on `root` would find nothing — proving the
    // fix actually requires shadow-root traversal, not just luck.
    expect(root.querySelectorAll('a[href]').length).toBe(0)

    const { privacyPolicy } = discoverPolicies(root)
    expect(privacyPolicy.best?.url).toContain('/privacy-policy')
  })

  it('still finds links inside a non-semantic footer container (div, not <footer>)', () => {
    const root = container(`<div class="site-footer-wrapper"><a href="/privacy-policy">Privacy Policy</a></div>`)
    const { privacyPolicy } = discoverPolicies(root)
    expect(privacyPolicy.best?.inFooter).toBe(true)
  })
})

describe('observePolicyLinks', () => {
  it('calls back when a link is added to the DOM dynamically', async () => {
    const onChange = vi.fn()
    const stop = observePolicyLinks(onChange)

    const link = document.createElement('a')
    link.href = '/privacy-policy'
    link.textContent = 'Privacy Policy'
    document.body.appendChild(link)

    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(onChange).toHaveBeenCalled()

    document.body.removeChild(link)
    stop()
  })

  it('does not call back for unrelated DOM changes', async () => {
    const onChange = vi.fn()
    const stop = observePolicyLinks(onChange)

    const div = document.createElement('div')
    div.textContent = 'just some text'
    document.body.appendChild(div)

    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(onChange).not.toHaveBeenCalled()

    document.body.removeChild(div)
    stop()
  })
})
