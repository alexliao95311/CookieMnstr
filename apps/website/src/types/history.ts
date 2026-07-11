export interface ScoreHistoryPoint {
  scannedAt: string
  score: number
}

export interface PolicyVersion {
  id: string
  effectiveAt: string
  summary: string
  contentHash: string
  url: string
}
