import { describe, expect, it } from 'vitest'
import { dedupeTrackers, scanForTrackers } from '../content/detectTrackers'
import type { DetectedTracker } from '../types/trackers'

function makeTracker(id: string, matchedUrl: string): DetectedTracker {
  return {
    id,
    provider: id,
    category: 'analytics',
    riskLevel: 'medium',
    matchedUrl,
    detectionMethod: 'script_src',
    detectedAt: '2026-07-10T00:00:00.000Z',
  }
}

describe('dedupeTrackers', () => {
  it('keeps only the first finding per tracker id', () => {
    const trackers = [
      makeTracker('google-analytics', 'https://google-analytics.com/a.js'),
      makeTracker('google-analytics', 'https://google-analytics.com/b.js'),
      makeTracker('meta-pixel', 'https://connect.facebook.net/x.js'),
    ]
    const deduped = dedupeTrackers(trackers)
    expect(deduped).toHaveLength(2)
    expect(deduped.map((t) => t.id).sort()).toEqual(['google-analytics', 'meta-pixel'])
    expect(deduped.find((t) => t.id === 'google-analytics')?.matchedUrl).toBe('https://google-analytics.com/a.js')
  })

  it('returns an empty list unchanged', () => {
    expect(dedupeTrackers([])).toEqual([])
  })
})

describe('scanForTrackers', () => {
  function container(html: string): HTMLDivElement {
    const div = document.createElement('div')
    div.innerHTML = html
    return div
  }

  it('detects trackers from script src, iframe src, image beacons, and preload links', () => {
    const root = container(`
      <script src="https://www.google-analytics.com/analytics.js"></script>
      <iframe src="https://td.doubleclick.net/td"></iframe>
      <img src="https://ct.pinterest.com/v3/?event=init" />
      <link rel="preload" href="https://static.hotjar.com/c/hotjar.js" />
      <script src="https://example.com/unrelated.js"></script>
    `)

    const trackers = scanForTrackers(root)
    const ids = trackers.map((t) => t.id).sort()

    expect(ids).toEqual(['google-ads', 'google-analytics', 'hotjar', 'pinterest-tag'])
    expect(trackers.find((t) => t.id === 'google-analytics')?.detectionMethod).toBe('script_src')
    expect(trackers.find((t) => t.id === 'google-ads')?.detectionMethod).toBe('iframe_src')
    expect(trackers.find((t) => t.id === 'pinterest-tag')?.detectionMethod).toBe('image_beacon')
    expect(trackers.find((t) => t.id === 'hotjar')?.detectionMethod).toBe('link_preload')
  })

  it('detects trackers from inline script patterns', () => {
    const root = container(`<script>fbq('init', '123'); fbq('track', 'PageView');</script>`)
    const trackers = scanForTrackers(root)
    expect(trackers).toHaveLength(1)
    expect(trackers[0].id).toBe('meta-pixel')
    expect(trackers[0].detectionMethod).toBe('inline_script')
  })

  it('deduplicates when the same tracker appears via multiple elements', () => {
    const root = container(`
      <script src="https://www.google-analytics.com/analytics.js"></script>
      <script src="https://www.google-analytics.com/analytics.js"></script>
    `)
    expect(scanForTrackers(root)).toHaveLength(1)
  })

  it('returns an empty list when no known trackers are present', () => {
    const root = container(`<script src="https://example.com/app.js"></script>`)
    expect(scanForTrackers(root)).toEqual([])
  })
})
