import { describe, expect, it } from 'vitest'
import { generateNextSteps } from '../lib/nextSteps'
import type { ScanResult } from '../types/scans'

function baseScan(overrides: Partial<ScanResult> = {}): ScanResult {
  return {
    domain: 'example.com',
    scannedAt: '2026-07-11T00:00:00.000Z',
    cookieScan: {
      status: 'ok',
      domain: 'example.com',
      cookies: [],
      counts: {
        total: 0,
        sessionCount: 0,
        persistentCount: 0,
        overThirtyDaysCount: 0,
        overOneYearCount: 0,
        secureCount: 0,
        httpOnlyCount: 0,
        byCategory: { essential: 0, preferences: 0, analytics: 0, advertising: 0, unknown: 0 },
      },
    },
    trackers: [],
    policy: {
      privacyPolicy: {
        best: {
          url: 'https://example.com/privacy',
          text: 'Privacy',
          kind: 'privacy_policy',
          score: 90,
          sameOrigin: true,
          inFooter: true,
          reason: 'match',
        },
        candidates: [],
      },
      terms: { best: null, candidates: [] },
      cookiePolicy: { best: null, candidates: [] },
      privacyChoices: { best: null, candidates: [] },
    },
    consentBanner: { detected: true, actions: [{ type: 'reject_all', label: 'Reject all' }], warnings: [] },
    score: { startingScore: 100, deductions: [], finalScore: 100, grade: 'A' },
    ...overrides,
  }
}

describe('generateNextSteps', () => {
  it('always returns at least one next step', () => {
    const steps = generateNextSteps(baseScan())
    expect(steps.length).toBeGreaterThanOrEqual(1)
    expect(steps.some((s) => s.id === 'consent-reject-all')).toBe(true)
    expect(steps.some((s) => s.id === 'baseline-read-policy')).toBe(true)
  })

  it('recommends reject all when available', () => {
    const steps = generateNextSteps(
      baseScan({
        trackers: [
          {
            id: 'meta',
            provider: 'Meta Pixel',
            category: 'advertising',
            riskLevel: 'high',
            matchedUrl: 'https://connect.facebook.net/x.js',
            detectionMethod: 'script_src',
            detectedAt: '2026-07-11T00:00:00.000Z',
          },
        ],
      }),
    )
    expect(steps.some((s) => s.id === 'consent-reject-all')).toBe(true)
    expect(steps.some((s) => s.id === 'trackers-advertising')).toBe(true)
  })

  it('prioritizes session recording over analytics', () => {
    const steps = generateNextSteps(
      baseScan({
        consentBanner: { detected: false, actions: [], warnings: [] },
        trackers: [
          {
            id: 'hotjar',
            provider: 'Hotjar',
            category: 'session_recording',
            riskLevel: 'high',
            matchedUrl: 'https://static.hotjar.com/x.js',
            detectionMethod: 'script_src',
            detectedAt: '2026-07-11T00:00:00.000Z',
          },
          {
            id: 'ga',
            provider: 'Google Analytics',
            category: 'analytics',
            riskLevel: 'medium',
            matchedUrl: 'https://www.google-analytics.com/x.js',
            detectionMethod: 'script_src',
            detectedAt: '2026-07-11T00:00:00.000Z',
          },
        ],
      }),
    )
    expect(steps[0].id).toBe('trackers-session-recording')
  })

  it('warns when no privacy policy link is found', () => {
    const steps = generateNextSteps(
      baseScan({
        policy: {
          privacyPolicy: { best: null, candidates: [] },
          terms: { best: null, candidates: [] },
          cookiePolicy: { best: null, candidates: [] },
          privacyChoices: { best: null, candidates: [] },
        },
      }),
    )
    expect(steps.some((s) => s.id === 'policy-missing')).toBe(true)
  })

  it('handles legacy scans missing consent banner arrays', () => {
    const steps = generateNextSteps(
      baseScan({
        consentBanner: { detected: true } as ScanResult['consentBanner'],
      }),
    )
    expect(steps.length).toBeGreaterThan(0)
  })

  it('caps output at six steps', () => {
    const steps = generateNextSteps(
      baseScan({
        cookieScan: {
          status: 'ok',
          domain: 'example.com',
          cookies: [],
          counts: {
            total: 5,
            sessionCount: 0,
            persistentCount: 5,
            overThirtyDaysCount: 5,
            overOneYearCount: 5,
            secureCount: 0,
            httpOnlyCount: 0,
            byCategory: { essential: 0, preferences: 0, analytics: 0, advertising: 3, unknown: 2 },
          },
        },
        consentBanner: {
          detected: true,
          actions: [],
          warnings: [
            {
              type: 'no_visible_reject',
              severity: 'high',
              explanation: 'No reject',
              evidence: 'test',
              confidence: 'high',
            },
            {
              type: 'preselected_nonessential',
              severity: 'high',
              explanation: 'Preselected',
              evidence: 'test',
              confidence: 'high',
            },
          ],
        },
        trackers: [
          {
            id: 'meta',
            provider: 'Meta',
            category: 'advertising',
            riskLevel: 'high',
            matchedUrl: 'https://x.com',
            detectionMethod: 'script_src',
            detectedAt: '2026-07-11T00:00:00.000Z',
          },
          {
            id: 'hotjar',
            provider: 'Hotjar',
            category: 'session_recording',
            riskLevel: 'high',
            matchedUrl: 'https://x.com',
            detectionMethod: 'script_src',
            detectedAt: '2026-07-11T00:00:00.000Z',
          },
        ],
      }),
    )
    expect(steps.length).toBeLessThanOrEqual(6)
  })
})
