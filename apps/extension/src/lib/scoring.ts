import type { CookieCounts } from '../types/cookies'
import type { DetectedTracker } from '../types/trackers'
import type { ConsentBannerFinding, ScoreBreakdown, ScoreDeduction } from '../types/scans'
import type { DiscoveredPolicy } from '../types/policies'

const CATEGORY_CAPS = {
  trackers: 30,
  cookies: 25,
  consentBanner: 20,
  transparency: 15,
  security: 10,
} as const

function capDeduction(points: number, cap: number, alreadyUsed: number): number {
  return Math.max(0, Math.min(points, cap - alreadyUsed))
}

export function scoreTrackers(trackers: DetectedTracker[]): ScoreDeduction[] {
  const deductions: ScoreDeduction[] = []
  let used = 0

  const advertising = trackers.filter((t) => t.category === 'advertising')
  if (advertising.length > 0) {
    const points = capDeduction(advertising.length * 3, CATEGORY_CAPS.trackers, used)
    used += points
    deductions.push({
      ruleId: 'TRACKER_ADVERTISING',
      points,
      explanation: `${advertising.length} advertising tracker(s) detected`,
      evidence: advertising.map((t) => t.provider).join(', '),
      confidence: 'high',
    })
  }

  const sessionRecording = trackers.filter((t) => t.category === 'session_recording')
  if (sessionRecording.length > 0) {
    const points = capDeduction(sessionRecording.length * 5, CATEGORY_CAPS.trackers, used)
    used += points
    deductions.push({
      ruleId: 'TRACKER_SESSION_RECORDING',
      points,
      explanation: `${sessionRecording.length} session-recording tracker(s) detected`,
      evidence: sessionRecording.map((t) => t.provider).join(', '),
      confidence: 'high',
    })
  }

  const analytics = trackers.filter((t) => t.category === 'analytics')
  if (analytics.length > 0) {
    const points = capDeduction(analytics.length * 1, CATEGORY_CAPS.trackers, used)
    used += points
    deductions.push({
      ruleId: 'TRACKER_ANALYTICS',
      points,
      explanation: `${analytics.length} analytics tracker(s) detected`,
      evidence: analytics.map((t) => t.provider).join(', '),
      confidence: 'medium',
    })
  }

  return deductions
}

export function scoreCookies(counts: CookieCounts): ScoreDeduction[] {
  const deductions: ScoreDeduction[] = []
  let used = 0

  if (counts.byCategory.advertising > 0) {
    const points = capDeduction(counts.byCategory.advertising * 2, CATEGORY_CAPS.cookies, used)
    used += points
    deductions.push({
      ruleId: 'COOKIE_ADVERTISING',
      points,
      explanation: `${counts.byCategory.advertising} advertising cookie(s) found`,
      evidence: `${counts.byCategory.advertising} cookies classified as advertising`,
      confidence: 'high',
    })
  }

  if (counts.overOneYearCount > 0) {
    const points = capDeduction(counts.overOneYearCount * 3, CATEGORY_CAPS.cookies, used)
    used += points
    deductions.push({
      ruleId: 'COOKIE_LONG_LIVED',
      points,
      explanation: `${counts.overOneYearCount} cookie(s) persist longer than one year`,
      evidence: `${counts.overOneYearCount} cookies with expiration over 365 days`,
      confidence: 'high',
    })
  }

  const insecureCount = counts.total - counts.secureCount
  if (insecureCount > 0) {
    const points = capDeduction(insecureCount * 2, CATEGORY_CAPS.cookies, used)
    used += points
    deductions.push({
      ruleId: 'COOKIE_INSECURE',
      points,
      explanation: `${insecureCount} cookie(s) missing the Secure flag`,
      evidence: `${insecureCount} cookies without Secure`,
      confidence: 'medium',
    })
  }

  return deductions
}

export function scoreConsentBanner(finding: ConsentBannerFinding): ScoreDeduction[] {
  if (!finding.detected) {
    return [
      {
        ruleId: 'CONSENT_BANNER_MISSING',
        points: capDeduction(8, CATEGORY_CAPS.consentBanner, 0),
        explanation: 'No cookie consent banner was detected',
        evidence: 'No dialog or overlay matching consent-banner heuristics was found',
        confidence: 'low',
      },
    ]
  }

  const deductions: ScoreDeduction[] = []
  let used = 0
  for (const signal of finding.signals) {
    const points = capDeduction(
      signal.severity === 'high' ? 8 : signal.severity === 'medium' ? 5 : 2,
      CATEGORY_CAPS.consentBanner,
      used,
    )
    used += points
    deductions.push({
      ruleId: `CONSENT_BANNER_${signal.id.toUpperCase()}`,
      points,
      explanation: signal.description,
      evidence: signal.description,
      confidence: signal.severity === 'high' ? 'high' : 'medium',
    })
  }
  return deductions
}

export function scoreTransparency(policy: DiscoveredPolicy): ScoreDeduction[] {
  const best = policy.privacyPolicy.best
  if (!best) {
    return [
      {
        ruleId: 'TRANSPARENCY_NO_POLICY',
        points: capDeduction(15, CATEGORY_CAPS.transparency, 0),
        explanation: 'No privacy policy link could be discovered',
        evidence: 'No matching link found for privacy, cookie, or terms policies',
        confidence: 'medium',
      },
    ]
  }
  if (best.score < 40) {
    return [
      {
        ruleId: 'TRANSPARENCY_WEAK_POLICY_LINK',
        points: capDeduction(6, CATEGORY_CAPS.transparency, 0),
        explanation: 'The discovered policy link had a low confidence score',
        evidence: `Best candidate: ${best.url} (score ${best.score})`,
        confidence: 'low',
      },
    ]
  }
  return []
}

export function computeScore(input: {
  trackers: DetectedTracker[]
  cookieCounts: CookieCounts
  consentBanner: ConsentBannerFinding
  policy: DiscoveredPolicy
}): ScoreBreakdown {
  const deductions = [
    ...scoreTrackers(input.trackers),
    ...scoreCookies(input.cookieCounts),
    ...scoreConsentBanner(input.consentBanner),
    ...scoreTransparency(input.policy),
  ]

  const startingScore = 100
  const totalDeducted = deductions.reduce((sum, d) => sum + d.points, 0)
  const finalScore = Math.max(0, Math.round(startingScore - totalDeducted))

  return {
    startingScore,
    deductions,
    finalScore,
    grade: gradeForScore(finalScore),
  }
}

export function gradeForScore(score: number): ScoreBreakdown['grade'] {
  if (score >= 90) return 'A'
  if (score >= 80) return 'B'
  if (score >= 70) return 'C'
  if (score >= 60) return 'D'
  return 'F'
}
