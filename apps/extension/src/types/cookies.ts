export type CookieCategory =
  | 'essential'
  | 'preferences'
  | 'analytics'
  | 'advertising'
  | 'unknown'

export interface ScannedCookie {
  name: string
  domain: string
  path: string
  secure: boolean
  httpOnly: boolean
  session: boolean
  sameSite: string
  expirationDate?: number
  firstParty: boolean
  category: CookieCategory
}

export interface CookieSummary {
  total: number
  byCategory: Record<CookieCategory, number>
  thirdPartyCount: number
  persistentOverOneYearCount: number
  insecureCount: number
}
