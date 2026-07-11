import { useEffect, useState } from 'react'
import { PolicyAiAnalysis } from '../components/PolicyAiAnalysis'
import type { CookieCounts } from '../types/cookies'
import type { ScanResult } from '../types/scans'
import type { DetectedTracker } from '../types/trackers'

interface PolicyLinkParam {
  label: string
  url: string
}

function parseParams(): { domain: string; groups: PolicyLinkParam[] } {
  const params = new URLSearchParams(window.location.search)
  const domain = params.get('domain') ?? ''
  let groups: PolicyLinkParam[] = []
  try {
    groups = JSON.parse(params.get('groups') ?? '[]')
  } catch {
    groups = []
  }
  return { domain, groups }
}

export function AnalysisPage() {
  const [{ domain, groups }] = useState(parseParams)
  const [trackers, setTrackers] = useState<DetectedTracker[]>([])
  const [cookieCounts, setCookieCounts] = useState<CookieCounts | null>(null)

  useEffect(() => {
    if (!domain) return
    chrome.runtime.sendMessage({ type: 'GET_SCAN_RESULT', domain }, (response: { result?: ScanResult }) => {
      if (response?.result) {
        setTrackers(response.result.trackers)
        setCookieCounts(response.result.cookieScan.counts)
      }
    })
  }, [domain])

  const emptyCookieCounts: CookieCounts = {
    total: 0,
    sessionCount: 0,
    persistentCount: 0,
    overThirtyDaysCount: 0,
    overOneYearCount: 0,
    secureCount: 0,
    httpOnlyCount: 0,
    byCategory: { essential: 0, preferences: 0, analytics: 0, advertising: 0, unknown: 0 },
  }

  return (
    <div className="min-h-screen bg-page text-ink">
      <header className="sticky top-0 z-10 border-b border-border bg-card/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-6 py-4 sm:px-10">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-imperial text-xl text-golden shadow-sm" aria-hidden="true">●</span>
          <div>
            <p className="text-base font-semibold tracking-tight text-imperial">CookieMnstr</p>
            <p className="text-xs text-muted">Policy analysis</p>
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-5xl flex-col gap-6 px-6 py-10 sm:px-10">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-steel">Policy report</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-imperial">Understand what the policy says</h1>
          <p className="mt-2 text-sm text-muted">AI-assisted disclosure summary for {domain || 'an unknown site'}.</p>
        </div>

      {groups.length === 0 && (
        <p className="text-sm text-neutral-500">No policy links were passed to this page.</p>
      )}

      <div className="flex flex-col gap-6">
        {groups.map((group) => (
          <section key={group.url} className="rounded-xl border border-border bg-card p-5 shadow-sm sm:p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-imperial">{group.label}</h2>
            </div>
            <a
              href={group.url}
              target="_blank"
              rel="noreferrer"
              className="mt-1 block truncate text-sm text-imperial-light hover:underline"
            >
              {group.url}
            </a>
            <PolicyAiAnalysis
              domain={domain}
              policyUrl={group.url}
              trackers={trackers}
              cookieCounts={cookieCounts ?? emptyCookieCounts}
              defaultExpanded
            />
          </section>
        ))}
      </div>
      </main>
    </div>
  )
}
