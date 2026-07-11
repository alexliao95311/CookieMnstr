export type CookieCategory =
  | 'essential'
  | 'preferences'
  | 'analytics'
  | 'advertising'
  | 'unknown'

/** Safe cookie metadata only — never includes the cookie's value. */
export interface CookieMetadata {
  name: string
  domain: string
  path: string
  sameSite: string
  session: boolean
  expirationDate?: number
  category: CookieCategory
  purpose: string
}

export interface CookieCounts {
  total: number
  sessionCount: number
  persistentCount: number
  overThirtyDaysCount: number
  overOneYearCount: number
  byCategory: Record<CookieCategory, number>
}

export type CookieScanStatus = 'ok' | 'permission_denied' | 'error'

export interface CookieScanResult {
  status: CookieScanStatus
  domain: string
  cookies: CookieMetadata[]
  counts: CookieCounts
  error?: string
}
