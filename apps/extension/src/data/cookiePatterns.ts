import type { CookieCategory } from '../types/cookies'

export interface CookiePattern {
  category: CookieCategory
  pattern: RegExp
  purpose: string
}

export const COOKIE_PATTERNS: CookiePattern[] = [
  // Analytics
  {
    category: 'analytics',
    pattern: /^_ga(_.*)?$/,
    purpose: 'Google Analytics measurement cookie used for visitor and session tracking.',
  },
  {
    category: 'analytics',
    pattern: /^_gid$/,
    purpose: 'Google Analytics visitor identifier used to distinguish users.',
  },
  {
    category: 'analytics',
    pattern: /^_gat/,
    purpose: 'Google Analytics request throttling cookie.',
  },
  {
    category: 'analytics',
    pattern: /^_hj/,
    purpose: 'Hotjar analytics cookie used for session recording and behavior analysis.',
  },
  {
    category: 'analytics',
    pattern: /^_clck$/,
    purpose: 'Cloudflare analytics cookie used for visitor tracking.',
  },
  {
    category: 'analytics',
    pattern: /^_clsk$/,
    purpose: 'Cloudflare analytics cookie used for visitor tracking.',
  },
  {
    category: 'analytics',
    pattern: /^amplitude_/,
    purpose: 'Amplitude analytics cookie used for event tracking.',
  },
  {
    category: 'analytics',
    pattern: /^mp_/,
    purpose: 'Mixpanel analytics cookie used to track user behavior.',
  },

  // Advertising
  {
    category: 'advertising',
    pattern: /^_fbp$/,
    purpose: 'Facebook advertising cookie used to deliver targeted ads.',
  },
  {
    category: 'advertising',
    pattern: /^_fbc$/,
    purpose: 'Facebook click tracking cookie used for ad attribution.',
  },
  {
    category: 'advertising',
    pattern: /^fr$/,
    purpose: 'Facebook advertising identifier used for personalized ads.',
  },
  {
    category: 'advertising',
    pattern: /^ide$/i,
    purpose: 'Meta advertising cookie used for ad measurement.',
  },
  {
    category: 'advertising',
    pattern: /^_gcl_/,
    purpose: 'Google conversion tracking cookie used for ad attribution.',
  },
  {
    category: 'advertising',
    pattern: /^muid$/i,
    purpose: 'Microsoft advertising identifier used for tracking and targeting.',
  },
  {
    category: 'advertising',
    pattern: /^ttp$/,
    purpose: 'TikTok advertising cookie used for tracking ad interactions.',
  },
  {
    category: 'advertising',
    pattern: /^_ttp$/,
    purpose: 'TikTok advertising cookie used for tracking ad interactions.',
  },
  {
    category: 'advertising',
    pattern: /^_uetsid$/,
    purpose: 'Microsoft advertising session cookie used for tracking.',
  },
  {
    category: 'advertising',
    pattern: /^_uetvid$/,
    purpose: 'Microsoft advertising identifier used for tracking.',
  },

  // Preferences
  {
    category: 'preferences',
    pattern: /^cookie_?consent/i,
    purpose: 'Stores cookie consent preferences selected by the user.',
  },
  {
    category: 'preferences',
    pattern: /^locale$/i,
    purpose: 'Stores language or locale preference.',
  },
  {
    category: 'preferences',
    pattern: /^lang(uage)?$/i,
    purpose: 'Stores language preference for the website.',
  },
  {
    category: 'preferences',
    pattern: /^theme$/i,
    purpose: 'Stores the selected display theme or appearance setting.',
  },
  {
    category: 'preferences',
    pattern: /^currency$/i,
    purpose: 'Stores currency preference for the website.',
  },

  // Essential / authentication
  {
    category: 'essential',
    pattern: /^sessionid$/i,
    purpose: 'Session cookie used to keep you logged in.',
  },
  {
    category: 'essential',
    pattern: /^csrftoken$/i,
    purpose: 'CSRF protection token used to prevent cross-site request forgery.',
  },
  {
    category: 'essential',
    pattern: /^xsrf-token$/i,
    purpose: 'CSRF protection token used to prevent cross-site request forgery.',
  },
  {
    category: 'essential',
    pattern: /^__Secure-/,
    purpose: 'A secure site cookie used for authentication or session state.',
  },
  {
    category: 'essential',
    pattern: /^__Host-/,
    purpose: 'A secure host-only cookie used for authentication or session state.',
  },
  {
    category: 'essential',
    pattern: /^connect\.sid$/i,
    purpose: 'Express session identifier used for keeping you logged in.',
  },
  {
    category: 'essential',
    pattern: /^jsessionid$/i,
    purpose: 'Java application session cookie used to keep you logged in.',
  },
  {
    category: 'essential',
    pattern: /^auth_token$/i,
    purpose: 'Authentication token used for user login or access.',
  },
  {
    category: 'essential',
    pattern: /^access_token$/i,
    purpose: 'Access token used to authorize requests.',
  },
  {
    category: 'essential',
    pattern: /^refresh_token$/i,
    purpose: 'Refresh token used to renew authentication sessions.',
  },
  {
    category: 'essential',
    pattern: /session/i,
    purpose: 'Session cookie used to preserve your browsing session.',
  },
  {
    category: 'essential',
    pattern: /csrf/i,
    purpose: 'CSRF protection token used to prevent cross-site request forgery.',
  },
  {
    category: 'essential',
    pattern: /auth/i,
    purpose: 'Authentication-related cookie used for login or permissions.',
  },
  {
    category: 'essential',
    pattern: /token/i,
    purpose: 'Authentication token used for secure requests.',
  },
]

export function classifyCookieName(name: string): CookieCategory {
  for (const { category, pattern } of COOKIE_PATTERNS) {
    if (pattern.test(name)) return category
  }
  return 'unknown'
}

export function describeCookieName(name: string): string {
  for (const { pattern, purpose } of COOKIE_PATTERNS) {
    if (pattern.test(name)) return purpose
  }
  return 'Unknown cookie purpose; likely a site-specific or custom cookie.'
}
