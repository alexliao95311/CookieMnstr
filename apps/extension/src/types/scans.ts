import type { CookieSummary, ScannedCookie } from './cookies'
import type { DetectedTracker } from './trackers'
import type { DiscoveredPolicy } from './policies'

export interface ConsentBannerSignal {
  id: string
  description: string
  severity: 'low' | 'medium' | 'high'
}

export interface ConsentBannerFinding {
  detected: boolean
  signals: ConsentBannerSignal[]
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
  cookies: ScannedCookie[]
  cookieSummary: CookieSummary
  trackers: DetectedTracker[]
  policy: DiscoveredPolicy
  consentBanner: ConsentBannerFinding
  score: ScoreBreakdown
}
