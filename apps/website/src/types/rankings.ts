import type { WebsiteSummary } from './website'

export interface RankingEntry extends WebsiteSummary {
  rank: number
  scoreChange30d: number | null
}

export interface RankingsResponse {
  category: string | null
  entries: RankingEntry[]
}
