import type { CookieCounts } from '../types/cookies'
import type { StructuredPolicyAnalysis } from '../types/policyAnalysis'
import type { DetectedTracker } from '../types/trackers'

export interface PolicyFlag {
  id: string
  summary: string
  detail: string
  confidence: 'low' | 'medium' | 'high'
}

function isUnclearOrUnmentioned(value: string): boolean {
  return value === 'unclear' || value === 'not_mentioned'
}

/** Compares the policy's structured disclosures against what was actually
 * observed on the page (trackers, cookies) — flags a possible gap, never a
 * legal conclusion. Also surfaces a few notable disclosures directly from
 * the policy text itself (e.g. sale of data), independent of behavior. */
export function derivePolicyFlags(
  analysis: StructuredPolicyAnalysis,
  scan: { trackers: DetectedTracker[]; cookieCounts: CookieCounts },
): PolicyFlag[] {
  const flags: PolicyFlag[] = []

  const hasAdvertisingTracker = scan.trackers.some((t) => t.category === 'advertising')
  if (hasAdvertisingTracker && analysis.dataSharing.advertisers.value !== 'true') {
    flags.push({
      id: 'advertising_sharing_gap',
      summary: 'Possible disclosure gap: advertising technology detected',
      detail:
        'An advertising tracker was detected on this page, but the policy does not clearly confirm sharing data with advertisers.',
      confidence: 'medium',
    })
  }

  const hasSessionRecordingTracker = scan.trackers.some((t) => t.category === 'session_recording')
  if (hasSessionRecordingTracker && analysis.dataCollected.browsingActivity.value !== 'true') {
    flags.push({
      id: 'browsing_activity_gap',
      summary: 'Possible disclosure gap: session-recording technology detected',
      detail:
        'A session-recording tracker was detected on this page, but the policy does not clearly confirm collecting browsing activity.',
      confidence: 'medium',
    })
  }

  const hasAnalyticsTracker = scan.trackers.some((t) => t.category === 'analytics')
  if (hasAnalyticsTracker && analysis.dataUsage.analytics.value !== 'true') {
    flags.push({
      id: 'analytics_usage_gap',
      summary: 'Possible disclosure gap: analytics technology detected',
      detail:
        'An analytics tracker was detected on this page, but the policy does not clearly confirm analytics usage.',
      confidence: 'low',
    })
  }

  if (
    scan.cookieCounts.overOneYearCount > 0 &&
    isUnclearOrUnmentioned(analysis.other.retentionPeriodClarity.value)
  ) {
    flags.push({
      id: 'retention_unclear',
      summary: 'Possible disclosure gap: long-lived cookies without a clear retention period',
      detail: `${scan.cookieCounts.overOneYearCount} cookie(s) on this page persist longer than one year, but the policy does not clearly state a retention period.`,
      confidence: 'medium',
    })
  }

  if (analysis.dataSharing.saleOfData.value === 'true') {
    flags.push({
      id: 'sale_of_data_disclosed',
      summary: 'Policy states your data may be sold',
      detail: analysis.dataSharing.saleOfData.evidence || 'The policy discloses sale of personal data.',
      confidence: analysis.dataSharing.saleOfData.confidence,
    })
  }

  if (analysis.dataUsage.aiOrModelTraining.value === 'true') {
    flags.push({
      id: 'ai_training_disclosed',
      summary: 'Policy states your data may be used to train AI models',
      detail: analysis.dataUsage.aiOrModelTraining.evidence || 'The policy discloses use of data for AI/model training.',
      confidence: analysis.dataUsage.aiOrModelTraining.confidence,
    })
  }

  if (
    analysis.dataSharing.saleOfData.value === 'true' &&
    analysis.userRights.optOutOfSaleOrSharing.value !== 'true'
  ) {
    flags.push({
      id: 'no_clear_opt_out',
      summary: 'Sale of data is disclosed without a clearly described opt-out',
      detail: 'The policy discloses selling data, but does not clearly describe how to opt out of that sale.',
      confidence: 'medium',
    })
  }

  if (analysis.other.childrenOrMinors.value === 'not_mentioned') {
    flags.push({
      id: 'children_not_mentioned',
      summary: "Policy doesn't mention children's or minors' data",
      detail: 'No language about children or minors was found in the analyzed policy.',
      confidence: 'low',
    })
  }

  return flags
}
