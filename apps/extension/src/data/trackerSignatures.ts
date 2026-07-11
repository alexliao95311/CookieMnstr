import type { TrackerSignature } from '../types/trackers'

export const TRACKER_SIGNATURES: TrackerSignature[] = [
  {
    id: 'google-analytics',
    name: 'Google Analytics',
    category: 'analytics',
    matchHosts: ['google-analytics.com', 'analytics.google.com'],
  },
  {
    id: 'google-tag-manager',
    name: 'Google Tag Manager',
    category: 'analytics',
    matchHosts: ['googletagmanager.com'],
  },
  {
    id: 'meta-pixel',
    name: 'Meta Pixel',
    category: 'advertising',
    matchHosts: ['connect.facebook.net'],
  },
  {
    id: 'google-ads',
    name: 'Google Ads',
    category: 'advertising',
    matchHosts: ['googleadservices.com', 'googlesyndication.com', 'doubleclick.net'],
  },
  {
    id: 'tiktok-pixel',
    name: 'TikTok Pixel',
    category: 'advertising',
    matchHosts: ['analytics.tiktok.com'],
  },
  {
    id: 'microsoft-ads',
    name: 'Microsoft Advertising (Bing Ads)',
    category: 'advertising',
    matchHosts: ['bat.bing.com'],
  },
  {
    id: 'hotjar',
    name: 'Hotjar',
    category: 'session_recording',
    matchHosts: ['hotjar.com', 'static.hotjar.com'],
  },
  {
    id: 'microsoft-clarity',
    name: 'Microsoft Clarity',
    category: 'session_recording',
    matchHosts: ['clarity.ms'],
  },
  {
    id: 'fullstory',
    name: 'FullStory',
    category: 'session_recording',
    matchHosts: ['fullstory.com'],
  },
  {
    id: 'segment',
    name: 'Segment',
    category: 'analytics',
    matchHosts: ['cdn.segment.com'],
  },
  {
    id: 'amplitude',
    name: 'Amplitude',
    category: 'analytics',
    matchHosts: ['cdn.amplitude.com', 'api.amplitude.com'],
  },
  {
    id: 'linkedin-insight',
    name: 'LinkedIn Insight Tag',
    category: 'advertising',
    matchHosts: ['snap.licdn.com', 'px.ads.linkedin.com'],
  },
  {
    id: 'twitter-pixel',
    name: 'X (Twitter) Pixel',
    category: 'advertising',
    matchHosts: ['static.ads-twitter.com', 'analytics.twitter.com'],
  },
  {
    id: 'facebook-social',
    name: 'Facebook Social Plugin',
    category: 'social',
    matchHosts: ['platform.twitter.com', 'connect.facebook.net'],
  },
  {
    id: 'intercom',
    name: 'Intercom',
    category: 'other',
    matchHosts: ['widget.intercom.io'],
  },
]

export function matchTrackerSignature(url: string): TrackerSignature | null {
  let host: string
  try {
    host = new URL(url, window.location.href).hostname
  } catch {
    return null
  }
  return (
    TRACKER_SIGNATURES.find((sig) =>
      sig.matchHosts.some((h) => host === h || host.endsWith(`.${h}`)),
    ) ?? null
  )
}
