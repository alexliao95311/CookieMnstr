import { describe, expect, it } from 'vitest'
import { matchTrackerSignature } from '../data/trackerSignatures'

describe('matchTrackerSignature', () => {
  it('matches Google Analytics by hostname', () => {
    const match = matchTrackerSignature('https://www.google-analytics.com/analytics.js')
    expect(match?.id).toBe('google-analytics')
  })

  it('matches subdomains of a signature host', () => {
    const match = matchTrackerSignature('https://static.hotjar.com/c/hotjar-123.js')
    expect(match?.id).toBe('hotjar')
  })

  it('matches Meta Pixel', () => {
    const match = matchTrackerSignature('https://connect.facebook.net/en_US/fbevents.js')
    expect(match?.id).toBe('meta-pixel')
  })

  it('returns null for unrecognized hosts', () => {
    expect(matchTrackerSignature('https://example.com/app.js')).toBeNull()
  })

  it('returns null for malformed urls', () => {
    expect(matchTrackerSignature('not-a-url')).toBeNull()
  })
})
