export type Grade = 'A' | 'B' | 'C' | 'D' | 'F'

export type WarningConfidence = 'low' | 'medium' | 'high'

export interface ScoreDeduction {
  ruleId: string
  title: string
  description: string
  evidence: string | { summary?: string; observed?: string; policy?: string }
  pointsDeducted: number
  confidence: WarningConfidence
  severity?: string
  category?: string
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
  severity: string
  category: string
}

export interface PositivePractice {
  id: string
  title: string
  description: string
}

export interface BehaviorPolicyFinding {
  ruleId: string
  title: string
  severity: string
  explanation: string
  observedEvidence: string
  policyEvidence: string
  confidence: WarningConfidence
  scoreImpact: number
}

export interface CookieSummary {
  total: number
  byCategory: Record<string, number>
  thirdPartyCount: number
  persistentOverOneYearCount: number
}

export interface TrackerSummary {
  id: string
  name: string
  category: string
}

export interface ScanContext {
  scannedAt: string
  extensionVersion: string | null
  source: string
  sourceLabel: string
}

export interface WebsiteSummary {
  domain: string
  displayName: string
  category: string
  score: number
  grade: Grade
  lastScannedAt: string
  isDemo: boolean
}

export interface CategoryRank {
  rank: number | null
  totalInCategory: number
  category: string
  categoryLabel: string
  isRankable: boolean
  message: string | null
}

export interface WebsiteProfile extends WebsiteSummary {
  categoryRank: CategoryRank | null
  trackerCount: number
  scoreBreakdown: ScoreBreakdown
  warnings: Warning[]
  positivePractices: PositivePractice[]
  behaviorPolicyFindings: BehaviorPolicyFinding[]
  cookieSummary: CookieSummary | null
  trackers: TrackerSummary[]
  scanContext: ScanContext | null
  policyUrl: string | null
  policySummary: string | null
}

export interface PolicyChangeSummary {
  domain: string
  displayName: string
  policyUrl: string
  summary: string
  changedAt: string
  isDemo: boolean
}

export interface ScoreTrendEntry {
  domain: string
  displayName: string
  score: number
  previousScore: number
  scoreChange: number
  isDemo: boolean
}

export interface HomePageData {
  recentlyAnalyzed: WebsiteSummary[]
  topRanked: Array<WebsiteSummary & { rank: number; trackerCount: number }>
  recentPolicyChanges: PolicyChangeSummary[]
  recentlyImproved: ScoreTrendEntry[]
  recentlyDeclined: ScoreTrendEntry[]
}
