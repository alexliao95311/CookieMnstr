import type { TrackerSignature } from '../types/trackers'

export const TRACKER_SIGNATURES: TrackerSignature[] = [
  // ---- Analytics ----
  {
    id: 'google-analytics',
    provider: 'Google Analytics',
    category: 'analytics',
    domainPatterns: ['google-analytics.com', 'analytics.google.com'],
    scriptPatterns: [/\bgtag\(/, /\bga\(/, /_gaq\.push/],
    riskLevel: 'medium',
    description: 'Web analytics that reports page views and events back to Google.',
  },
  {
    id: 'mixpanel',
    provider: 'Mixpanel',
    category: 'analytics',
    domainPatterns: ['cdn.mxpnl.com', 'api.mixpanel.com'],
    scriptPatterns: [/mixpanel\.init/],
    riskLevel: 'medium',
    description: 'Product analytics that tracks events tied to a user or device identifier.',
  },
  {
    id: 'amplitude',
    provider: 'Amplitude',
    category: 'analytics',
    domainPatterns: ['cdn.amplitude.com', 'api.amplitude.com', 'api2.amplitude.com'],
    scriptPatterns: [/amplitude\.getInstance/],
    riskLevel: 'medium',
    description: 'Product analytics that tracks user behavior across sessions.',
  },
  {
    id: 'adobe-analytics',
    provider: 'Adobe Analytics',
    category: 'analytics',
    domainPatterns: ['sc.omtrdc.net', '2o7.net'],
    scriptPatterns: [/AppMeasurement/, /\bs_code\b/],
    riskLevel: 'medium',
    description: 'Enterprise web analytics reporting page and event data to Adobe.',
  },
  {
    id: 'matomo',
    provider: 'Matomo',
    category: 'analytics',
    domainPatterns: ['matomo.cloud', 'piwik.pro'],
    scriptPatterns: [/_paq\.push/],
    riskLevel: 'low',
    description: 'Web analytics platform, often self-hosted, that can be configured for privacy.',
  },
  {
    id: 'heap',
    provider: 'Heap Analytics',
    category: 'analytics',
    domainPatterns: ['cdn.heapanalytics.com', 'heapanalytics.com'],
    scriptPatterns: [/heap\.load\(/],
    riskLevel: 'medium',
    description: 'Automatically captures user interactions for retroactive analytics.',
  },
  {
    id: 'snowplow',
    provider: 'Snowplow',
    category: 'analytics',
    domainPatterns: ['sp.snowplowanalytics.com', 'collector.snplow.com'],
    scriptPatterns: [/snowplow\(/],
    riskLevel: 'medium',
    description: 'Event-tracking analytics pipeline that can capture detailed behavioral data.',
  },

  // ---- Advertising ----
  {
    id: 'meta-pixel',
    provider: 'Meta Pixel',
    category: 'advertising',
    domainPatterns: ['connect.facebook.net'],
    scriptPatterns: [/\bfbq\(/],
    riskLevel: 'high',
    description: 'Cross-site advertising pixel used for ad targeting and conversion tracking.',
  },
  {
    id: 'tiktok-pixel',
    provider: 'TikTok Pixel',
    category: 'advertising',
    domainPatterns: ['analytics.tiktok.com'],
    scriptPatterns: [/\bttq\.load\(/],
    riskLevel: 'high',
    description: 'Advertising pixel used for TikTok ad targeting and conversion tracking.',
  },
  {
    id: 'google-ads',
    provider: 'Google Ads',
    category: 'advertising',
    domainPatterns: ['googleadservices.com', 'googlesyndication.com', 'doubleclick.net'],
    riskLevel: 'high',
    description: 'Ad serving and remarketing network used for cross-site ad targeting.',
  },
  {
    id: 'microsoft-advertising',
    provider: 'Microsoft Advertising',
    category: 'advertising',
    domainPatterns: ['bat.bing.com'],
    scriptPatterns: [/uetq\.push/],
    riskLevel: 'medium',
    description: 'Universal Event Tracking pixel used for Microsoft/Bing ad conversion tracking.',
  },
  {
    id: 'linkedin-insight',
    provider: 'LinkedIn Insight Tag',
    category: 'advertising',
    domainPatterns: ['snap.licdn.com', 'px.ads.linkedin.com'],
    riskLevel: 'medium',
    description: 'Advertising tag used for LinkedIn conversion tracking and retargeting.',
  },
  {
    id: 'x-ads-pixel',
    provider: 'X (Twitter) Ads Pixel',
    category: 'advertising',
    domainPatterns: ['static.ads-twitter.com'],
    scriptPatterns: [/twq\(/],
    riskLevel: 'medium',
    description: 'Advertising pixel used for X (Twitter) ad conversion tracking.',
  },
  {
    id: 'pinterest-tag',
    provider: 'Pinterest Tag',
    category: 'advertising',
    domainPatterns: ['ct.pinterest.com'],
    scriptPatterns: [/pintrk\(/],
    riskLevel: 'medium',
    description: 'Advertising tag used for Pinterest ad conversion tracking.',
  },

  // ---- Session recording ----
  {
    id: 'hotjar',
    provider: 'Hotjar',
    category: 'session_recording',
    domainPatterns: ['static.hotjar.com', 'script.hotjar.com'],
    scriptPatterns: [/\bhj\(/],
    riskLevel: 'high',
    description: 'Records mouse movement, clicks, and scrolling to reconstruct user sessions.',
  },
  {
    id: 'fullstory',
    provider: 'FullStory',
    category: 'session_recording',
    domainPatterns: ['edge.fullstory.com', 'fullstory.com'],
    scriptPatterns: [/FS\.identify/],
    riskLevel: 'high',
    description: 'Session-replay tool that can capture detailed on-page interaction data.',
  },
  {
    id: 'microsoft-clarity',
    provider: 'Microsoft Clarity',
    category: 'session_recording',
    domainPatterns: ['clarity.ms'],
    scriptPatterns: [/clarity\(/],
    riskLevel: 'high',
    description: 'Session-replay and heatmap tool that records on-page behavior.',
  },
  {
    id: 'mouseflow',
    provider: 'Mouseflow',
    category: 'session_recording',
    domainPatterns: ['cdn.mouseflow.com'],
    riskLevel: 'high',
    description: 'Session-replay tool that records mouse movement and page interactions.',
  },
  {
    id: 'lucky-orange',
    provider: 'Lucky Orange',
    category: 'session_recording',
    domainPatterns: ['cdn.luckyorange.com'],
    riskLevel: 'high',
    description: 'Session-replay and heatmap tool that records visitor interactions.',
  },
  {
    id: 'smartlook',
    provider: 'Smartlook',
    category: 'session_recording',
    domainPatterns: ['rec.smartlook.com', 'cdn.smartlook.com'],
    riskLevel: 'high',
    description: 'Session-replay tool that records visitor behavior on the page.',
  },

  // ---- Customer support ----
  {
    id: 'intercom',
    provider: 'Intercom',
    category: 'customer_support',
    domainPatterns: ['widget.intercom.io', 'js.intercomcdn.com'],
    scriptPatterns: [/Intercom\(/],
    riskLevel: 'low',
    description: 'Customer messaging widget that may load a support chat and identify logged-in users.',
  },
  {
    id: 'zendesk-chat',
    provider: 'Zendesk Chat',
    category: 'customer_support',
    domainPatterns: ['static.zdassets.com', 'v2.zopim.com'],
    riskLevel: 'low',
    description: 'Live-chat widget for customer support conversations.',
  },
  {
    id: 'drift',
    provider: 'Drift',
    category: 'customer_support',
    domainPatterns: ['js.driftt.com'],
    riskLevel: 'low',
    description: 'Conversational marketing and support chat widget.',
  },
  {
    id: 'crisp',
    provider: 'Crisp',
    category: 'customer_support',
    domainPatterns: ['client.crisp.chat'],
    riskLevel: 'low',
    description: 'Live-chat widget for customer support conversations.',
  },
  {
    id: 'tawkto',
    provider: 'Tawk.to',
    category: 'customer_support',
    domainPatterns: ['embed.tawk.to'],
    riskLevel: 'low',
    description: 'Live-chat widget for customer support conversations.',
  },

  // ---- Social widgets ----
  {
    id: 'facebook-social-plugin',
    provider: 'Facebook Social Plugin',
    category: 'social',
    domainPatterns: ['staticxx.facebook.com'],
    riskLevel: 'medium',
    description: 'Embedded social widget (like/share button) that can load even without interaction.',
  },
  {
    id: 'x-widgets',
    provider: 'X (Twitter) Widgets',
    category: 'social',
    domainPatterns: ['platform.twitter.com'],
    riskLevel: 'medium',
    description: 'Embedded tweet or follow-button widget from X (Twitter).',
  },
  {
    id: 'linkedin-share',
    provider: 'LinkedIn Share Plugin',
    category: 'social',
    domainPatterns: ['platform.linkedin.com'],
    riskLevel: 'medium',
    description: 'Embedded LinkedIn share/follow widget.',
  },
  {
    id: 'pinterest-save',
    provider: 'Pinterest Save Button',
    category: 'social',
    domainPatterns: ['assets.pinterest.com'],
    riskLevel: 'low',
    description: 'Embedded Pinterest save/follow widget.',
  },
  {
    id: 'instagram-embed',
    provider: 'Instagram Embed',
    category: 'social',
    domainPatterns: ['www.instagram.com'],
    riskLevel: 'medium',
    description: 'Embedded Instagram post or profile widget.',
  },

  // ---- Tag management ----
  {
    id: 'google-tag-manager',
    provider: 'Google Tag Manager',
    category: 'tag_management',
    domainPatterns: ['googletagmanager.com'],
    scriptPatterns: [/dataLayer\.push/],
    riskLevel: 'medium',
    description: 'Loads and manages other tracking/marketing scripts; can inject additional trackers dynamically.',
  },
  {
    id: 'adobe-launch',
    provider: 'Adobe Launch',
    category: 'tag_management',
    domainPatterns: ['assets.adobedtm.com'],
    riskLevel: 'medium',
    description: 'Tag manager that can load and configure other tracking scripts.',
  },
  {
    id: 'tealium',
    provider: 'Tealium iQ',
    category: 'tag_management',
    domainPatterns: ['tags.tiqcdn.com'],
    riskLevel: 'medium',
    description: 'Tag manager that can load and configure other tracking scripts.',
  },
  {
    id: 'segment',
    provider: 'Segment',
    category: 'tag_management',
    domainPatterns: ['cdn.segment.com'],
    scriptPatterns: [/analytics\.load\(/],
    riskLevel: 'medium',
    description: 'Customer data platform that can forward events to many downstream analytics/advertising tools.',
  },
]

function matchesHost(host: string, pattern: string): boolean {
  return host === pattern || host.endsWith(`.${pattern}`)
}

export function matchTrackerSignatureByDomain(url: string): TrackerSignature | null {
  let host: string
  try {
    host = new URL(url, window.location.href).hostname
  } catch {
    return null
  }
  return TRACKER_SIGNATURES.find((sig) => sig.domainPatterns.some((p) => matchesHost(host, p))) ?? null
}

export function matchTrackerSignatureByScript(scriptText: string): TrackerSignature | null {
  return TRACKER_SIGNATURES.find((sig) => sig.scriptPatterns?.some((pattern) => pattern.test(scriptText))) ?? null
}
