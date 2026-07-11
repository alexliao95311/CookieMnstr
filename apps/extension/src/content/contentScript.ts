import { scanForTrackers, observeTrackers } from './detectTrackers'
import { discoverPolicies, observePolicyLinks } from './detectPolicies'
import { detectConsentBanner } from './detectConsentBanner'
import type { ExtensionMessage } from '../types/messages'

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
  const message: ExtensionMessage = {
    type: 'CONTENT_SCAN_RESULT',
    domain: window.location.hostname,
    payload: {
      trackers: scanForTrackers(),
      policy: discoverPolicies(),
      consentBanner: detectConsentBanner(),
    },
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
