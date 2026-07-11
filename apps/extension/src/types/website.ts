import type { ScoreBreakdown } from './scans'

export interface WebsiteProfile {
  domain: string
  displayName: string
  category: string
  score: number
  grade: ScoreBreakdown['grade']
  lastScannedAt: string
  scoreBreakdown: ScoreBreakdown
  warnings: Array<{
    id: string
    summary: string
    detail: string
    confidence: string
    createdAt: string
  }>
  policyUrl: string | null
  policySummary: string | null
}
