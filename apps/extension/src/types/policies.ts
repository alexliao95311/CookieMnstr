export type PolicyLinkKind =
  | 'privacy_policy'
  | 'cookie_policy'
  | 'terms'
  | 'legal'
  | 'do_not_sell'

export interface PolicyCandidate {
  url: string
  text: string
  kind: PolicyLinkKind
  score: number
  sameOrigin: boolean
  inFooter: boolean
}

export interface DiscoveredPolicy {
  best: PolicyCandidate | null
  candidates: PolicyCandidate[]
}
