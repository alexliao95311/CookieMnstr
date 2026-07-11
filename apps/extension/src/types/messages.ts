import type { DetectedTracker } from './trackers'
import type { DiscoveredPolicy } from './policies'
import type { ConsentBannerFinding, ScanResult } from './scans'

export interface ContentScanPayload {
  trackers: DetectedTracker[]
  policy: DiscoveredPolicy
  consentBanner: ConsentBannerFinding
}

export type ExtensionMessage =
  | { type: 'CONTENT_SCAN_RESULT'; domain: string; payload: ContentScanPayload }
  | { type: 'GET_SCAN_RESULT'; domain: string }
  | { type: 'SCAN_RESULT_UPDATED'; domain: string; result: ScanResult }
  | { type: 'REQUEST_RESCAN'; domain: string }

export interface MessageResponse {
  ok: boolean
  result?: ScanResult
  error?: string
}
