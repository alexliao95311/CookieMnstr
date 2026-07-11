import { matchTrackerSignature } from '../data/trackerSignatures'
import type { DetectedTracker } from '../types/trackers'

const TRACKED_SELECTOR = 'script[src], iframe[src], img[src], link[href]'

function elementKind(el: Element): DetectedTracker['element'] {
  const tag = el.tagName.toLowerCase()
  if (tag === 'script' || tag === 'iframe' || tag === 'img') return tag
  return 'link'
}

function urlFor(el: Element): string | null {
  return el.getAttribute('src') ?? el.getAttribute('href')
}

function detectFromElement(el: Element): DetectedTracker | null {
  const url = urlFor(el)
  if (!url) return null
  const signature = matchTrackerSignature(url)
  if (!signature) return null
  return {
    id: signature.id,
    name: signature.name,
    category: signature.category,
    matchedUrl: url,
    element: elementKind(el),
  }
}

export function scanForTrackers(root: ParentNode = document): DetectedTracker[] {
  const found = new Map<string, DetectedTracker>()
  root.querySelectorAll(TRACKED_SELECTOR).forEach((el) => {
    const tracker = detectFromElement(el)
    if (tracker) found.set(tracker.id, tracker)
  })
  return Array.from(found.values())
}

export function observeTrackers(onNewTracker: (tracker: DetectedTracker) => void): () => void {
  const seen = new Set(scanForTrackers().map((t) => t.id))

  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      mutation.addedNodes.forEach((node) => {
        if (!(node instanceof Element)) return
        const candidates = node.matches(TRACKED_SELECTOR)
          ? [node]
          : Array.from(node.querySelectorAll(TRACKED_SELECTOR))
        for (const candidate of candidates) {
          const tracker = detectFromElement(candidate)
          if (tracker && !seen.has(tracker.id)) {
            seen.add(tracker.id)
            onNewTracker(tracker)
          }
        }
      })
    }
  })

  observer.observe(document.documentElement, { childList: true, subtree: true })
  return () => observer.disconnect()
}
