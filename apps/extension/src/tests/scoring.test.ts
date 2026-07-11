import { describe, expect, it } from 'vitest'
import { computeScore, gradeForScore } from '../lib/scoring'
import type { CookieCounts } from '../types/cookies'
import type { DiscoveredPolicy, PolicyCandidate } from '../types/policies'

const emptyCookieCounts: CookieCounts = {
  total: 0,
  sessionCount: 0,
  persistentCount: 0,
  overThirtyDaysCount: 0,
  overOneYearCount: 0,
  secureCount: 0,
  httpOnlyCount: 0,
  byCategory: { essential: 0, preferences: 0, analytics: 0, advertising: 0, unknown: 0 },
}

const emptyPolicyGroup = { best: null, candidates: [] }
const noPolicy: DiscoveredPolicy = {
  privacyPolicy: emptyPolicyGroup,
  terms: emptyPolicyGroup,
  cookiePolicy: emptyPolicyGroup,
  privacyChoices: emptyPolicyGroup,
}

function policyWithPrivacyCandidate(overrides: Partial<PolicyCandidate> = {}): DiscoveredPolicy {
  const candidate: PolicyCandidate = {
    url: 'https://example.com/privacy',
    text: 'Privacy Policy',
    kind: 'privacy_policy',
    score: 90,
    sameOrigin: true,
    inFooter: true,
    reason: 'exact link text match for "Privacy Policy"',
    ...overrides,
  }
  return { ...noPolicy, privacyPolicy: { best: candidate, candidates: [candidate] } }
}

describe('gradeForScore', () => {
  it('maps scores to letter grades', () => {
    expect(gradeForScore(95)).toBe('A')
    expect(gradeForScore(85)).toBe('B')
    expect(gradeForScore(75)).toBe('C')
    expect(gradeForScore(65)).toBe('D')
    expect(gradeForScore(40)).toBe('F')
  })
})

describe('computeScore', () => {
  it('gives a perfect score when nothing suspicious is found', () => {
    const result = computeScore({
      trackers: [],
      cookieCounts: emptyCookieCounts,
      consentBanner: { detected: true, actions: [], warnings: [] },
      policy: policyWithPrivacyCandidate(),
    })
    expect(result.finalScore).toBe(100)
    expect(result.grade).toBe('A')
    expect(result.deductions).toHaveLength(0)
  })

  it('deducts points for advertising trackers and long-lived cookies', () => {
    const result = computeScore({
      trackers: [
        {
          id: 'meta-pixel',
          provider: 'Meta Pixel',
          category: 'advertising',
          riskLevel: 'high',
          matchedUrl: 'https://connect.facebook.net/x.js',
          detectionMethod: 'script_src',
          detectedAt: '2026-07-10T00:00:00.000Z',
        },
      ],
      cookieCounts: {
        ...emptyCookieCounts,
        total: 2,
        persistentCount: 2,
        secureCount: 2,
        overOneYearCount: 2,
        byCategory: { ...emptyCookieCounts.byCategory, advertising: 2 },
      },
      consentBanner: { detected: false, actions: [], warnings: [] },
      policy: noPolicy,
    })
    expect(result.finalScore).toBeLessThan(100)
    expect(result.deductions.some((d) => d.ruleId === 'TRACKER_ADVERTISING')).toBe(true)
    expect(result.deductions.some((d) => d.ruleId === 'COOKIE_LONG_LIVED')).toBe(true)
    expect(result.deductions.some((d) => d.ruleId === 'CONSENT_BANNER_MISSING')).toBe(true)
    expect(result.deductions.some((d) => d.ruleId === 'TRANSPARENCY_NO_POLICY')).toBe(true)
  })

  it('deducts points for cookies missing the Secure flag', () => {
    const result = computeScore({
      trackers: [],
      cookieCounts: { ...emptyCookieCounts, total: 3, sessionCount: 3, secureCount: 1 },
      consentBanner: { detected: true, actions: [], warnings: [] },
      policy: policyWithPrivacyCandidate({ text: 'Privacy' }),
    })
    const insecureDeduction = result.deductions.find((d) => d.ruleId === 'COOKIE_INSECURE')
    expect(insecureDeduction).toBeDefined()
    expect(insecureDeduction?.explanation).toContain('2 cookie(s)')
  })

  it('never deducts more than a category cap', () => {
    const manyTrackers = Array.from({ length: 20 }, (_, i) => ({
      id: `tracker-${i}`,
      provider: `Tracker ${i}`,
      category: 'session_recording' as const,
      riskLevel: 'high' as const,
      matchedUrl: `https://tracker${i}.example.com/x.js`,
      detectionMethod: 'script_src' as const,
      detectedAt: '2026-07-10T00:00:00.000Z',
    }))
    const result = computeScore({
      trackers: manyTrackers,
      cookieCounts: emptyCookieCounts,
      consentBanner: { detected: true, actions: [], warnings: [] },
      policy: policyWithPrivacyCandidate({ text: 'Privacy' }),
    })
    const trackerDeductions = result.deductions
      .filter((d) => d.ruleId.startsWith('TRACKER_'))
      .reduce((sum, d) => sum + d.points, 0)
    expect(trackerDeductions).toBeLessThanOrEqual(30)
    expect(result.finalScore).toBeGreaterThanOrEqual(0)
  })
})
