export type TrackerCategory =
  | 'analytics'
  | 'advertising'
  | 'session_recording'
  | 'customer_support'
  | 'social'
  | 'tag_management'

export type TrackerRiskLevel = 'low' | 'medium' | 'high'

export type TrackerDetectionMethod =
  | 'script_src'
  | 'iframe_src'
  | 'image_beacon'
  | 'link_preload'
  | 'inline_script'

export interface TrackerSignature {
  id: string
  provider: string
  category: TrackerCategory
  /** Hostnames (or hostname suffixes) matched against script/iframe/img/link URLs. */
  domainPatterns: string[]
  /** Optional patterns matched against inline <script> text content (e.g. `fbq(`). */
  scriptPatterns?: RegExp[]
  riskLevel: TrackerRiskLevel
  /** Short, neutral explanation — never claims specific data was transmitted. */
  description: string
}

export interface DetectedTracker {
  id: string
  provider: string
  category: TrackerCategory
  riskLevel: TrackerRiskLevel
  /** The URL (or domain, for inline-script matches) where the signature was found. */
  matchedUrl: string
  detectionMethod: TrackerDetectionMethod
  detectedAt: string
}
