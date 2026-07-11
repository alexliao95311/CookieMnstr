import type { CookieCategory } from '../types/cookies'

export interface CookiePattern {
  category: CookieCategory
  pattern: RegExp
}

export const COOKIE_PATTERNS: CookiePattern[] = [
  // Analytics
  { category: 'analytics', pattern: /^_ga(_.*)?$/ },
  { category: 'analytics', pattern: /^_gid$/ },
  { category: 'analytics', pattern: /^_gat/ },
  { category: 'analytics', pattern: /^_hj/ },
  { category: 'analytics', pattern: /^_clck$/ },
  { category: 'analytics', pattern: /^_clsk$/ },
  { category: 'analytics', pattern: /^amplitude_/ },
  { category: 'analytics', pattern: /^mp_/ },

  // Advertising
  { category: 'advertising', pattern: /^_fbp$/ },
  { category: 'advertising', pattern: /^_fbc$/ },
  { category: 'advertising', pattern: /^fr$/ },
  { category: 'advertising', pattern: /^ide$/i },
  { category: 'advertising', pattern: /^_gcl_/ },
  { category: 'advertising', pattern: /^muid$/i },
  { category: 'advertising', pattern: /^ttp$/ },
  { category: 'advertising', pattern: /^_ttp$/ },
  { category: 'advertising', pattern: /^_uetsid$/ },
  { category: 'advertising', pattern: /^_uetvid$/ },

  // Preferences
  { category: 'preferences', pattern: /^cookie_?consent/i },
  { category: 'preferences', pattern: /^locale$/i },
  { category: 'preferences', pattern: /^lang(uage)?$/i },
  { category: 'preferences', pattern: /^theme$/i },
  { category: 'preferences', pattern: /^currency$/i },

  // Essential / authentication
  { category: 'essential', pattern: /^sessionid$/i },
  { category: 'essential', pattern: /^csrftoken$/i },
  { category: 'essential', pattern: /^xsrf-token$/i },
  { category: 'essential', pattern: /^__Secure-/ },
  { category: 'essential', pattern: /^__Host-/ },
  { category: 'essential', pattern: /^connect\.sid$/i },
  { category: 'essential', pattern: /^jsessionid$/i },
  { category: 'essential', pattern: /^auth_token$/i },
  { category: 'essential', pattern: /^access_token$/i },
  { category: 'essential', pattern: /^refresh_token$/i },
  { category: 'essential', pattern: /session/i },
  { category: 'essential', pattern: /csrf/i },
  { category: 'essential', pattern: /auth/i },
  { category: 'essential', pattern: /token/i },
]

export function classifyCookieName(name: string): CookieCategory {
  for (const { category, pattern } of COOKIE_PATTERNS) {
    if (pattern.test(name)) return category
  }
  return 'unknown'
}
