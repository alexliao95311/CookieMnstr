import { describe, expect, it } from 'vitest'
import { buildUploadPayload } from '../lib/uploadPayload'
import type { ScanResult } from '../types/scans'

const scanResult: ScanResult = {
  domain: 'example.com',
  scannedAt: '2026-07-10T12:00:00Z',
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
  trackers: [{ id: 'ga', name: 'Google Analytics', category: 'analytics', matchedUrl: 'https://google-analytics.com', element: 'script' }],
  policy: { best: { url: 'https://example.com/privacy', text: 'Privacy', kind: 'privacy_policy', score: 90, sameOrigin: true, inFooter: true }, candidates: [] },
  consentBanner: { detected: true, signals: [] },
  score: { startingScore: 100, deductions: [], finalScore: 99, grade: 'A' },
}

describe('buildUploadPayload', () => {
  it('includes extension version and scan summary fields', () => {
    const payload = buildUploadPayload(scanResult, '0.1.0')
    expect(payload.extensionVersion).toBe('0.1.0')
    expect(payload.domain).toBe('example.com')
    expect(payload.trackers).toHaveLength(1)
    expect(payload.score.finalScore).toBe(99)
  })
})
