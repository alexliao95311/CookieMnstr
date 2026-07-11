import type { ScanResult } from '../types/scans'
import type { ScanUploadPayload } from '../types/upload'

export function buildUploadPayload(result: ScanResult, extensionVersion: string): ScanUploadPayload {
  return {
    domain: result.domain,
    scannedAt: result.scannedAt,
    extensionVersion,
    cookieScan: result.cookieScan,
    trackers: result.trackers,
    policy: result.policy,
    consentBanner: result.consentBanner,
    score: result.score,
  }
}
