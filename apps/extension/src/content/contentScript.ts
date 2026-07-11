import { scanForTrackers, observeTrackers } from './detectTrackers'
import { discoverPolicies } from './detectPolicies'
import { detectConsentBanner } from './detectConsentBanner'
import type { ExtensionMessage } from '../types/messages'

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
  sendScanResult()
  observeTrackers(() => sendScanResult())
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init)
} else {
  init()
}
