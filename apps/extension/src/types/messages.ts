import type { DetectedTracker } from './trackers'
import type { DiscoveredPolicy } from './policies'
import type { ConsentBannerFinding, ScanResult } from './scans'
import type { UploadStatus } from './upload'

export interface ContentScanPayload {
  trackers: DetectedTracker[]
  policy: DiscoveredPolicy
  consentBanner: ConsentBannerFinding
}

export interface PageInfo {
  url: string
  title: string
  capturedAt: string
}

export type ExtensionMessage =
  | { type: 'CONTENT_SCAN_RESULT'; domain: string; payload: ContentScanPayload }
  | { type: 'PAGE_INFO'; payload: PageInfo }
  | { type: 'GET_SCAN_RESULT'; domain: string }
  | { type: 'SCAN_RESULT_UPDATED'; domain: string; result: ScanResult }
  | { type: 'REQUEST_RESCAN'; domain: string }
  | { type: 'GET_CONTRIBUTE_SETTING' }
  | { type: 'SET_CONTRIBUTE_SETTING'; enabled: boolean }
  | { type: 'GET_UPLOAD_STATUS'; domain: string }
  | { type: 'UPLOAD_STATUS_UPDATED'; domain: string; status: UploadStatus }

export interface MessageResponse {
  ok: boolean
  result?: ScanResult
  error?: string
  contributeEnabled?: boolean
  uploadStatus?: UploadStatus
}
