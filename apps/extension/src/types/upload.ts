import type { CookieScanResult } from './cookies'
import type { DiscoveredPolicy } from './policies'
import type { ConsentBannerFinding, ScoreBreakdown } from './scans'
import type { DetectedTracker } from './trackers'

export type UploadStatus = 'not_shared' | 'uploading' | 'shared' | 'failed'

/** Sanitized payload sent to POST /api/scans. Never includes cookie values or credentials. */
export interface ScanUploadPayload {
  domain: string
  scannedAt: string
  extensionVersion: string
  cookieScan: CookieScanResult
  trackers: DetectedTracker[]
  policy: DiscoveredPolicy
  consentBanner: ConsentBannerFinding
  score: ScoreBreakdown
}
