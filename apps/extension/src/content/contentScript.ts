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

let stopObservers: (() => void) | null = null

function isExtensionContextValid(): boolean {
  try {
    return Boolean(chrome.runtime?.id)
  } catch {
    return false
  }
}

/** Reloading/updating the extension while this content script is still
 * attached to an old tab makes every chrome.runtime.* call throw
 * "Extension context invalidated" — there is nothing to recover, so stop
 * observing (the tab's next navigation gets a fresh content script) instead
 * of leaving an uncaught error on every future mutation. */
function safeSendMessage(message: ExtensionMessage): void {
  if (!isExtensionContextValid()) {
    stopObservers?.()
    stopObservers = null
    return
  }
  try {
    chrome.runtime.sendMessage(message)
  } catch (error) {
    console.warn('[CookieMnstr] could not reach the extension background (likely reloaded)', error)
    stopObservers?.()
    stopObservers = null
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
  safeSendMessage(message)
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
  safeSendMessage(message)
}

function init(): void {
  sendPageInfo()
  sendScanResult()
  const stopTrackerObserver = observeTrackers(() => sendScanResult())
  const stopPolicyObserver = observePolicyLinks(() => sendScanResult())
  stopObservers = () => {
    stopTrackerObserver()
    stopPolicyObserver()
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init)
} else {
  init()
}
