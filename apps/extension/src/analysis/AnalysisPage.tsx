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
    <div className="mx-auto flex max-w-3xl flex-col gap-6 p-8">
      <header>
        <h1 className="text-xl font-semibold text-neutral-900">Policy analysis</h1>
        <p className="mt-1 text-sm text-neutral-500">{domain || 'Unknown site'}</p>
      </header>

      {groups.length === 0 && (
        <p className="text-sm text-neutral-500">No policy links were passed to this page.</p>
      )}

      <div className="flex flex-col gap-6">
        {groups.map((group) => (
          <section key={group.url} className="rounded-lg border border-neutral-200 p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-neutral-900">{group.label}</h2>
            </div>
            <a
              href={group.url}
              target="_blank"
              rel="noreferrer"
              className="mt-1 block truncate text-sm text-blue-600 hover:underline"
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
    </div>
  )
}
