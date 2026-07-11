export type PolicyLinkKind = 'privacy_policy' | 'terms' | 'cookie_policy' | 'privacy_choices'

export interface PolicyCandidate {
  url: string
  text: string
  kind: PolicyLinkKind
  /** Deterministic confidence score; higher is a stronger match. */
  score: number
  sameOrigin: boolean
  inFooter: boolean
  /** Human-readable explanation of why this link was matched. */
  reason: string
}

export interface PolicyGroup {
  best: PolicyCandidate | null
  candidates: PolicyCandidate[]
}

export interface DiscoveredPolicy {
  privacyPolicy: PolicyGroup
  terms: PolicyGroup
  cookiePolicy: PolicyGroup
  privacyChoices: PolicyGroup
}
