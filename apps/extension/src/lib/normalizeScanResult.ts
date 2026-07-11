import type { CookieCounts, CookieScanResult } from '../types/cookies'
import type { DiscoveredPolicy } from '../types/policies'
import type { ScanResult } from '../types/scans'
import type {
  DetectedTracker,
  TrackerCategory,
  TrackerDetectionMethod,
  TrackerRiskLevel,
} from '../types/trackers'
import { gradeForScore } from './scoring'

const TRACKER_CATEGORIES = new Set<TrackerCategory>([
  'analytics',
  'advertising',
  'session_recording',
  'customer_support',
  'social',
  'tag_management',
])

const TRACKER_METHODS = new Set<TrackerDetectionMethod>([
  'script_src',
  'iframe_src',
  'image_beacon',
  'link_preload',
  'inline_script',
])

const TRACKER_RISK_LEVELS = new Set<TrackerRiskLevel>(['low', 'medium', 'high'])

function normalizeTracker(raw: Partial<DetectedTracker> | undefined, index: number): DetectedTracker {
  const category = TRACKER_CATEGORIES.has(raw?.category as TrackerCategory)
    ? (raw!.category as TrackerCategory)
    : 'tag_management'
  const detectionMethod = TRACKER_METHODS.has(raw?.detectionMethod as TrackerDetectionMethod)
    ? (raw!.detectionMethod as TrackerDetectionMethod)
    : 'script_src'
  const riskLevel = TRACKER_RISK_LEVELS.has(raw?.riskLevel as TrackerRiskLevel)
    ? (raw!.riskLevel as TrackerRiskLevel)
    : 'medium'

  return {
    id: typeof raw?.id === 'string' && raw.id.length > 0 ? raw.id : `tracker-${index}`,
    provider: typeof raw?.provider === 'string' && raw.provider.length > 0 ? raw.provider : 'Unknown tracker',
    category,
    riskLevel,
    matchedUrl: typeof raw?.matchedUrl === 'string' ? raw.matchedUrl : '',
    detectionMethod,
    detectedAt: typeof raw?.detectedAt === 'string' ? raw.detectedAt : new Date().toISOString(),
  }
}

const emptyGroup = { best: null, candidates: [] }

const emptyPolicy: DiscoveredPolicy = {
  privacyPolicy: emptyGroup,
  terms: emptyGroup,
  cookiePolicy: emptyGroup,
  privacyChoices: emptyGroup,
}

function emptyCategoryCounts(): CookieCounts['byCategory'] {
  return { essential: 0, preferences: 0, analytics: 0, advertising: 0, unknown: 0 }
}

function emptyCookieCounts(): CookieCounts {
  return {
    total: 0,
    sessionCount: 0,
    persistentCount: 0,
    overThirtyDaysCount: 0,
    overOneYearCount: 0,
    secureCount: 0,
    httpOnlyCount: 0,
    byCategory: emptyCategoryCounts(),
  }
}

function normalizePolicyGroup(group: DiscoveredPolicy[keyof DiscoveredPolicy] | undefined) {
  return {
    best: group?.best ?? null,
    candidates: Array.isArray(group?.candidates) ? group.candidates : [],
  }
}

/** Fills missing fields on cached or partial scan payloads so UI code can
 * safely assume arrays and nested objects exist. */
export function normalizeScanResult(result: ScanResult | null | undefined): ScanResult | null {
  if (!result?.domain) return null

  const cookieScan: CookieScanResult = {
    status: result.cookieScan?.status ?? 'error',
    domain: result.cookieScan?.domain ?? result.domain,
    cookies: Array.isArray(result.cookieScan?.cookies) ? result.cookieScan.cookies : [],
    counts: {
      ...emptyCookieCounts(),
      ...result.cookieScan?.counts,
      byCategory: {
        ...emptyCategoryCounts(),
        ...result.cookieScan?.counts?.byCategory,
      },
    },
    ...(result.cookieScan?.error ? { error: result.cookieScan.error } : {}),
  }

  const policy = result.policy ?? emptyPolicy
  const finalScore = typeof result.score?.finalScore === 'number' ? result.score.finalScore : 100
  const deductions = Array.isArray(result.score?.deductions) ? result.score.deductions : []

  return {
    domain: result.domain,
    scannedAt: result.scannedAt ?? new Date().toISOString(),
    cookieScan,
    trackers: Array.isArray(result.trackers)
      ? result.trackers.map((tracker, index) => normalizeTracker(tracker, index))
      : [],
    policy: {
      privacyPolicy: normalizePolicyGroup(policy.privacyPolicy),
      terms: normalizePolicyGroup(policy.terms),
      cookiePolicy: normalizePolicyGroup(policy.cookiePolicy),
      privacyChoices: normalizePolicyGroup(policy.privacyChoices),
    },
    consentBanner: {
      detected: Boolean(result.consentBanner?.detected),
      actions: Array.isArray(result.consentBanner?.actions) ? result.consentBanner.actions : [],
      warnings: Array.isArray(result.consentBanner?.warnings) ? result.consentBanner.warnings : [],
    },
    score: {
      startingScore: typeof result.score?.startingScore === 'number' ? result.score.startingScore : 100,
      deductions,
      finalScore,
      grade: result.score?.grade ?? gradeForScore(finalScore),
    },
  }
}
