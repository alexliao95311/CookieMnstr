import { describe, expect, it } from 'vitest'
import { derivePolicyFlags } from '../lib/policyFlags'
import type { CookieCounts } from '../types/cookies'
import type { PolicyFieldClaim, PolicyFieldValue, StructuredPolicyAnalysis } from '../types/policyAnalysis'
import type { DetectedTracker } from '../types/trackers'

function claim(value: PolicyFieldValue = 'not_mentioned', evidence = ''): PolicyFieldClaim {
  return { value, evidence, confidence: 'medium' }
}

function baseAnalysis(): StructuredPolicyAnalysis {
  return {
    dataCollected: {
      accountInformation: claim(),
      paymentInformation: claim(),
      preciseLocation: claim(),
      approximateLocation: claim(),
      contacts: claim(),
      browsingActivity: claim(),
      deviceIdentifiers: claim(),
      biometricInformation: claim(),
      userContent: claim(),
    },
    dataUsage: {
      serviceOperation: claim(),
      personalization: claim(),
      analytics: claim(),
      advertising: claim(),
      fraudPrevention: claim(),
      aiOrModelTraining: claim(),
    },
    dataSharing: {
      serviceProviders: claim(),
      advertisers: claim(),
      affiliates: claim(),
      governmentOrLegalRequests: claim(),
      saleOfData: claim(),
    },
    userRights: {
      access: claim(),
      correction: claim(),
      deletion: claim(),
      portability: claim(),
      optOutOfSaleOrSharing: claim(),
    },
    other: {
      retentionPeriodClarity: claim(),
      childrenOrMinors: claim(),
      internationalTransfers: claim(),
      policyChangeNotice: claim(),
    },
  }
}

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

function tracker(category: DetectedTracker['category']): DetectedTracker {
  return {
    id: `${category}-tracker`,
    provider: `${category} tracker`,
    category,
    riskLevel: 'medium',
    matchedUrl: 'https://example.com/tracker.js',
    detectionMethod: 'script_src',
    detectedAt: '2026-07-10T00:00:00.000Z',
  }
}

describe('derivePolicyFlags', () => {
  it('flags an advertising-sharing gap when an ad tracker is detected but not disclosed', () => {
    const flags = derivePolicyFlags(baseAnalysis(), { trackers: [tracker('advertising')], cookieCounts: emptyCookieCounts })
    expect(flags.some((f) => f.id === 'advertising_sharing_gap')).toBe(true)
  })

  it('does not flag an advertising gap when the policy discloses advertiser sharing', () => {
    const analysis = { ...baseAnalysis() }
    analysis.dataSharing = { ...analysis.dataSharing, advertisers: claim('true') }
    const flags = derivePolicyFlags(analysis, { trackers: [tracker('advertising')], cookieCounts: emptyCookieCounts })
    expect(flags.some((f) => f.id === 'advertising_sharing_gap')).toBe(false)
  })

  it('flags a browsing-activity gap when a session-recording tracker is detected but not disclosed', () => {
    const flags = derivePolicyFlags(baseAnalysis(), {
      trackers: [tracker('session_recording')],
      cookieCounts: emptyCookieCounts,
    })
    expect(flags.some((f) => f.id === 'browsing_activity_gap')).toBe(true)
  })

  it('flags a retention gap when long-lived cookies exist and retention is unclear', () => {
    const flags = derivePolicyFlags(baseAnalysis(), {
      trackers: [],
      cookieCounts: { ...emptyCookieCounts, overOneYearCount: 3 },
    })
    const flag = flags.find((f) => f.id === 'retention_unclear')
    expect(flag).toBeDefined()
    expect(flag?.detail).toContain('3 cookie(s)')
  })

  it('does not flag retention when there are no long-lived cookies', () => {
    const flags = derivePolicyFlags(baseAnalysis(), { trackers: [], cookieCounts: emptyCookieCounts })
    expect(flags.some((f) => f.id === 'retention_unclear')).toBe(false)
  })

  it('surfaces a sale-of-data disclosure directly from the policy', () => {
    const analysis = { ...baseAnalysis() }
    analysis.dataSharing = { ...analysis.dataSharing, saleOfData: claim('true', 'We may sell data to partners.') }
    const flags = derivePolicyFlags(analysis, { trackers: [], cookieCounts: emptyCookieCounts })
    const flag = flags.find((f) => f.id === 'sale_of_data_disclosed')
    expect(flag).toBeDefined()
    expect(flag?.detail).toBe('We may sell data to partners.')
  })

  it('flags missing opt-out when sale of data is disclosed without an opt-out mechanism', () => {
    const analysis = { ...baseAnalysis() }
    analysis.dataSharing = { ...analysis.dataSharing, saleOfData: claim('true') }
    const flags = derivePolicyFlags(analysis, { trackers: [], cookieCounts: emptyCookieCounts })
    expect(flags.some((f) => f.id === 'no_clear_opt_out')).toBe(true)
  })

  it('does not flag missing opt-out when one is clearly disclosed', () => {
    const analysis = { ...baseAnalysis() }
    analysis.dataSharing = { ...analysis.dataSharing, saleOfData: claim('true') }
    analysis.userRights = { ...analysis.userRights, optOutOfSaleOrSharing: claim('true') }
    const flags = derivePolicyFlags(analysis, { trackers: [], cookieCounts: emptyCookieCounts })
    expect(flags.some((f) => f.id === 'no_clear_opt_out')).toBe(false)
  })

  it('returns no flags for a clean analysis with no observed trackers or long-lived cookies', () => {
    const analysis = { ...baseAnalysis() }
    analysis.other = { ...analysis.other, childrenOrMinors: claim('false') }
    const flags = derivePolicyFlags(analysis, { trackers: [], cookieCounts: emptyCookieCounts })
    expect(flags).toEqual([])
  })
})
