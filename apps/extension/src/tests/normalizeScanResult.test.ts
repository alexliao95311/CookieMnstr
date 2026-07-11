import { describe, expect, it } from 'vitest'
import { normalizeScanResult } from '../lib/normalizeScanResult'
import type { ScanResult } from '../types/scans'

function minimalScan(overrides: Record<string, unknown> = {}): ScanResult {
  return {
    domain: 'example.com',
    scannedAt: '2026-07-11T00:00:00.000Z',
    cookieScan: { status: 'ok', domain: 'example.com', cookies: [], counts: { total: 1 } },
    trackers: [{ id: 'google-analytics', provider: 'Google Analytics' }],
    policy: {},
    consentBanner: { detected: true },
    score: { finalScore: 80 },
    ...overrides,
  } as unknown as ScanResult
}

describe('normalizeScanResult', () => {
  it('returns null for missing domain', () => {
    expect(normalizeScanResult(null)).toBeNull()
    expect(normalizeScanResult({} as ScanResult)).toBeNull()
  })

  it('fills missing consent banner arrays', () => {
    const result = normalizeScanResult(minimalScan())!
    expect(result.consentBanner.actions).toEqual([])
    expect(result.consentBanner.warnings).toEqual([])
    expect(result.consentBanner.actions.some(() => true)).toBe(false)
  })

  it('fills missing tracker fields for legacy cached scans', () => {
    const result = normalizeScanResult(minimalScan())!
    expect(result.trackers).toHaveLength(1)
    expect(result.trackers[0].category).toBe('tag_management')
    expect(result.trackers[0].detectionMethod).toBe('script_src')
    expect(result.trackers[0].riskLevel).toBe('medium')
    expect(result.trackers[0].provider).toBe('Google Analytics')
  })

  it('preserves complete tracker payloads', () => {
    const result = normalizeScanResult(
      minimalScan({
        trackers: [
          {
            id: 'meta-pixel',
            provider: 'Meta Pixel',
            category: 'advertising',
            riskLevel: 'high',
            matchedUrl: 'https://connect.facebook.net/en_US/fbevents.js',
            detectionMethod: 'script_src',
            detectedAt: '2026-07-11T00:00:00.000Z',
          },
        ],
      }),
    )!
    expect(result.trackers[0]).toMatchObject({
      id: 'meta-pixel',
      category: 'advertising',
      detectionMethod: 'script_src',
      riskLevel: 'high',
    })
  })
})
