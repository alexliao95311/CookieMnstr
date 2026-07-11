export interface ScoreHistoryPoint {
  scannedAt: string
  score: number
}

export type PolicyChangeType =
  | 'ai_training_added'
  | 'advertising_sharing_added'
  | 'deletion_right_removed'
  | 'retention_wording_changed'
  | 'collected_data_category_added'
  | 'sharing_category_added'
  | 'field_removed'
  | 'field_changed'

export interface PolicyFieldChange {
  changeType: PolicyChangeType
  title: string
  description: string
  fieldPath: string
  previousValue: string
  newValue: string
}

export interface PolicyHistoryEvent {
  versionId: number
  createdAt: string
  policyUrl: string
  contentHash: string
  changes: PolicyFieldChange[]
  meaningful: boolean
}

export interface PolicyHistoryResponse {
  domain: string
  events: PolicyHistoryEvent[]
}
