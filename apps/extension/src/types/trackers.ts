export type TrackerCategory =
  | 'analytics'
  | 'advertising'
  | 'session_recording'
  | 'social'
  | 'other'

export interface TrackerSignature {
  id: string
  name: string
  category: TrackerCategory
  matchHosts: string[]
}

export interface DetectedTracker {
  id: string
  name: string
  category: TrackerCategory
  matchedUrl: string
  element: 'script' | 'iframe' | 'img' | 'link'
}
