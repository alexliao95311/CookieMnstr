import type { WebsiteSummary } from './website'

export interface RankingEntry extends WebsiteSummary {
  rank: number
  tiedCount: number
  trackerCount: number
}

export interface RankingsResponse {
  category: string | null
  categoryLabel: string | null
  entries: RankingEntry[]
  totalRanked: number
  excludedInsufficientEvidence: number
  message: string | null
}

export type RankingSortKey = 'rank' | 'score' | 'grade' | 'lastScannedAt' | 'trackerCount'
