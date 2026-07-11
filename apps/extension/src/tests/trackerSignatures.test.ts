import { describe, expect, it } from 'vitest'
import { matchTrackerSignatureByDomain, matchTrackerSignatureByScript, TRACKER_SIGNATURES } from '../data/trackerSignatures'

describe('tracker signature database', () => {
  it('contains at least 30 signatures across all required categories', () => {
    expect(TRACKER_SIGNATURES.length).toBeGreaterThanOrEqual(30)
    const categories = new Set(TRACKER_SIGNATURES.map((s) => s.category))
    expect(categories).toEqual(
      new Set(['analytics', 'advertising', 'session_recording', 'customer_support', 'social', 'tag_management']),
    )
  })
})

describe('matchTrackerSignatureByDomain', () => {
  it('matches Google Analytics by hostname', () => {
    const match = matchTrackerSignatureByDomain('https://www.google-analytics.com/analytics.js')
    expect(match?.id).toBe('google-analytics')
  })

  it('matches subdomains of a signature host', () => {
    const match = matchTrackerSignatureByDomain('https://static.hotjar.com/c/hotjar-123.js')
    expect(match?.id).toBe('hotjar')
  })

  it('matches Meta Pixel', () => {
    const match = matchTrackerSignatureByDomain('https://connect.facebook.net/en_US/fbevents.js')
    expect(match?.id).toBe('meta-pixel')
  })

  it('matches a customer-support and a tag-management signature', () => {
    expect(matchTrackerSignatureByDomain('https://widget.intercom.io/widget/abc')?.id).toBe('intercom')
    expect(matchTrackerSignatureByDomain('https://www.googletagmanager.com/gtm.js')?.id).toBe('google-tag-manager')
  })

  it('returns null for unrecognized hosts', () => {
    expect(matchTrackerSignatureByDomain('https://example.com/app.js')).toBeNull()
  })

  it('returns null for malformed urls', () => {
    expect(matchTrackerSignatureByDomain('not-a-url')).toBeNull()
  })
})

describe('matchTrackerSignatureByScript', () => {
  it('matches an inline Meta Pixel call', () => {
    const match = matchTrackerSignatureByScript("fbq('init', '123456'); fbq('track', 'PageView');")
    expect(match?.id).toBe('meta-pixel')
  })

  it('matches an inline Google Tag Manager dataLayer push', () => {
    const match = matchTrackerSignatureByScript('window.dataLayer = window.dataLayer || []; dataLayer.push({event: "x"});')
    expect(match?.id).toBe('google-tag-manager')
  })

  it('returns null when no script pattern matches', () => {
    expect(matchTrackerSignatureByScript('console.log("hello world")')).toBeNull()
  })
})
