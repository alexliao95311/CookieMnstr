import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import type { ScanResult } from '../types/scans'
import { submitScan } from '../lib/api'

const scanResult: ScanResult = {
  domain: 'example.com',
  scannedAt: '2026-07-10T12:00:00Z',
  cookieScan: {
    status: 'ok',
    domain: 'example.com',
    cookies: [
      {
        name: '_ga',
        domain: '.example.com',
        path: '/',
        secure: true,
        httpOnly: false,
        sameSite: 'lax',
        session: false,
        hostOnly: false,
        category: 'analytics',
        purpose: 'Google Analytics measurement cookie used for visitor and session tracking.',
      },
    ],
    counts: {
      total: 1,
      sessionCount: 0,
      persistentCount: 1,
      overThirtyDaysCount: 0,
      overOneYearCount: 0,
      secureCount: 1,
      httpOnlyCount: 0,
      byCategory: { essential: 0, preferences: 0, analytics: 1, advertising: 0, unknown: 0 },
    },
  },
  trackers: [],
  policy: {
    privacyPolicy: { best: null, candidates: [] },
    terms: { best: null, candidates: [] },
    cookiePolicy: { best: null, candidates: [] },
    privacyChoices: { best: null, candidates: [] },
  },
  consentBanner: { detected: false, actions: [], warnings: [] },
  score: { startingScore: 100, deductions: [], finalScore: 100, grade: 'A' },
}

describe('submitScan', () => {
  beforeEach(() => {
    vi.stubGlobal('chrome', {
      runtime: {
        getManifest: () => ({ version: '0.1.0' }),
      },
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('retries failed uploads up to two times', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 500 })
      .mockResolvedValueOnce({ ok: false, status: 500 })
      .mockResolvedValueOnce({ ok: true, status: 201 })
    vi.stubGlobal('fetch', fetchMock)

    await submitScan(scanResult)

    expect(fetchMock).toHaveBeenCalledTimes(3)
    const body = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))
    expect(body.extensionVersion).toBe('0.1.0')
    expect(body.domain).toBe('example.com')
    expect(body.cookieScan.cookies[0]).not.toHaveProperty('value')
  })

  it('throws after exhausting retries', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: false, status: 503 })
    vi.stubGlobal('fetch', fetchMock)

    await expect(submitScan(scanResult)).rejects.toThrow('Scan submission failed with status 503')
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })
})
