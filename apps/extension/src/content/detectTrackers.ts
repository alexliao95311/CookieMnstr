import { matchTrackerSignatureByDomain, matchTrackerSignatureByScript } from '../data/trackerSignatures'
import type { DetectedTracker, TrackerDetectionMethod, TrackerSignature } from '../types/trackers'

const URL_SELECTOR =
  'script[src], iframe[src], img[src], link[rel~="preload"][href], link[rel~="prefetch"][href], link[rel~="dns-prefetch"][href], link[rel~="preconnect"][href]'
const INLINE_SCRIPT_SELECTOR = 'script:not([src])'

function detectionMethodFor(el: Element): TrackerDetectionMethod {
  const tag = el.tagName.toLowerCase()
  if (tag === 'script') return 'script_src'
  if (tag === 'iframe') return 'iframe_src'
  if (tag === 'img') return 'image_beacon'
  return 'link_preload'
}

function urlFor(el: Element): string | null {
  return el.getAttribute('src') ?? el.getAttribute('href')
}

function toDetectedTracker(signature: TrackerSignature, matchedUrl: string, method: TrackerDetectionMethod): DetectedTracker {
  return {
    id: signature.id,
    provider: signature.provider,
    category: signature.category,
    riskLevel: signature.riskLevel,
    matchedUrl,
    detectionMethod: method,
    detectedAt: new Date().toISOString(),
  }
}

function detectFromUrlElement(el: Element): DetectedTracker | null {
  const url = urlFor(el)
  if (!url) return null
  const signature = matchTrackerSignatureByDomain(url)
  if (!signature) return null
  return toDetectedTracker(signature, url, detectionMethodFor(el))
}

function detectFromInlineScript(el: Element): DetectedTracker | null {
  const text = el.textContent
  if (!text) return null
  const signature = matchTrackerSignatureByScript(text)
  if (!signature) return null
  return toDetectedTracker(signature, window.location.hostname, 'inline_script')
}

/** Keeps only the first (highest-priority) finding per tracker id. */
export function dedupeTrackers(trackers: DetectedTracker[]): DetectedTracker[] {
  const seen = new Map<string, DetectedTracker>()
  for (const tracker of trackers) {
    if (!seen.has(tracker.id)) seen.set(tracker.id, tracker)
  }
  return Array.from(seen.values())
}

export function scanForTrackers(root: ParentNode = document): DetectedTracker[] {
  const fromUrls = Array.from(root.querySelectorAll(URL_SELECTOR))
    .map(detectFromUrlElement)
    .filter((t): t is DetectedTracker => t !== null)

  const fromInlineScripts = Array.from(root.querySelectorAll(INLINE_SCRIPT_SELECTOR))
    .map(detectFromInlineScript)
    .filter((t): t is DetectedTracker => t !== null)

  return dedupeTrackers([...fromUrls, ...fromInlineScripts])
}

export function observeTrackers(onNewTracker: (tracker: DetectedTracker) => void): () => void {
  const seen = new Set(scanForTrackers().map((t) => t.id))

  function considerNode(node: Node): void {
    if (!(node instanceof Element)) return

    const urlCandidates = node.matches(URL_SELECTOR) ? [node] : Array.from(node.querySelectorAll(URL_SELECTOR))
    for (const candidate of urlCandidates) {
      const tracker = detectFromUrlElement(candidate)
      if (tracker && !seen.has(tracker.id)) {
        seen.add(tracker.id)
        onNewTracker(tracker)
      }
    }

    const scriptCandidates = node.matches(INLINE_SCRIPT_SELECTOR)
      ? [node]
      : Array.from(node.querySelectorAll(INLINE_SCRIPT_SELECTOR))
    for (const candidate of scriptCandidates) {
      const tracker = detectFromInlineScript(candidate)
      if (tracker && !seen.has(tracker.id)) {
        seen.add(tracker.id)
        onNewTracker(tracker)
      }
    }
  }

  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      mutation.addedNodes.forEach(considerNode)
    }
  })

  observer.observe(document.documentElement, { childList: true, subtree: true })
  return () => observer.disconnect()
}
