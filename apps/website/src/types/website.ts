export type Grade = 'A' | 'B' | 'C' | 'D' | 'F'

export type WarningConfidence = 'low' | 'medium' | 'high'

export interface ScoreDeduction {
  ruleId: string
  points: number
  explanation: string
  evidence: string
  confidence: WarningConfidence
}

export interface ScoreBreakdown {
  startingScore: number
  deductions: ScoreDeduction[]
  finalScore: number
  grade: Grade
}

export interface Warning {
  id: string
  summary: string
  detail: string
  confidence: WarningConfidence
  createdAt: string
}

export interface WebsiteSummary {
  domain: string
  displayName: string
  category: string
  score: number
  grade: Grade
  lastScannedAt: string
}

export interface WebsiteProfile extends WebsiteSummary {
  scoreBreakdown: ScoreBreakdown
  warnings: Warning[]
  policyUrl: string | null
  policySummary: string | null
}
