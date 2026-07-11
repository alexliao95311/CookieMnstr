import type { CookieScanResult } from './cookies'
import type { DetectedTracker } from './trackers'
import type { DiscoveredPolicy } from './policies'

export type ConsentBannerActionType = 'accept_all' | 'reject_all' | 'manage_preferences' | 'close' | 'save_choices'

export interface ConsentBannerAction {
  type: ConsentBannerActionType
  label: string
}

export type ConsentWarningType =
  | 'no_visible_reject'
  | 'reject_requires_more_steps'
  | 'accept_visually_prominent'
  | 'preselected_nonessential'
  | 'blocks_page_access'
  | 'manipulative_wording'

/** Observational only — describes what was detected on the page, never a
 * legal conclusion about compliance. */
export interface ConsentBannerWarning {
  type: ConsentWarningType
  severity: 'low' | 'medium' | 'high'
  explanation: string
  evidence: string
  confidence: 'low' | 'medium' | 'high'
}

export interface ConsentBannerFinding {
  detected: boolean
  actions: ConsentBannerAction[]
  warnings: ConsentBannerWarning[]
}

export interface ScoreDeduction {
  ruleId: string
  points: number
  explanation: string
  evidence: string
  confidence: 'low' | 'medium' | 'high'
}

export interface ScoreBreakdown {
  startingScore: number
  deductions: ScoreDeduction[]
  finalScore: number
  grade: 'A' | 'B' | 'C' | 'D' | 'F'
}

export interface ScanResult {
  domain: string
  scannedAt: string
  cookieScan: CookieScanResult
  trackers: DetectedTracker[]
  policy: DiscoveredPolicy
  consentBanner: ConsentBannerFinding
  score: ScoreBreakdown
}
