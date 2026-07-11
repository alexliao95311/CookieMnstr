import { scanForTrackers, observeTrackers } from './detectTrackers'
import { discoverPolicies, emptyDiscoveredPolicy, observePolicyLinks } from './detectPolicies'
import { detectConsentBanner } from './detectConsentBanner'
import type { ExtensionMessage } from '../types/messages'
import type { ConsentBannerFinding } from '../types/scans'
import type { DetectedTracker } from '../types/trackers'
import type { DiscoveredPolicy } from '../types/policies'

/** Runs a detector in isolation: an unusual page structure that makes one
 * detector throw must not also wipe out the other two — each is reported
 * independently instead of one failure blanking the whole scan. */
function safely<T>(label: string, fallback: T, fn: () => T): T {
  try {
    return fn()
  } catch (error) {
    console.warn(`[CookieMnstr] ${label} detector failed on this page`, error)
    return fallback
  }
}

function sendPageInfo(): void {
  const message: ExtensionMessage = {
    type: 'PAGE_INFO',
    payload: {
      url: window.location.href,
      title: document.title,
      capturedAt: new Date().toISOString(),
    },
  }
  chrome.runtime.sendMessage(message)
}

function sendScanResult(): void {
  const trackers = safely<DetectedTracker[]>('tracker', [], () => scanForTrackers())
  const policy = safely<DiscoveredPolicy>('policy', emptyDiscoveredPolicy(), () => discoverPolicies())
  const consentBanner = safely<ConsentBannerFinding>(
    'consent-banner',
    { detected: false, actions: [], warnings: [] },
    () => detectConsentBanner(),
  )

  const message: ExtensionMessage = {
    type: 'CONTENT_SCAN_RESULT',
    domain: window.location.hostname,
    payload: { trackers, policy, consentBanner },
  }
  chrome.runtime.sendMessage(message)
}

function init(): void {
  sendPageInfo()
  sendScanResult()
  observeTrackers(() => sendScanResult())
  observePolicyLinks(() => sendScanResult())
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init)
} else {
  init()
}
