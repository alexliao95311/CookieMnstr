import { useEffect, useState } from 'react'
import { analyzePolicy } from '../lib/api'
import { derivePolicyFlags } from '../lib/policyFlags'
import { getCachedPolicyAnalysis, saveCachedPolicyAnalysis } from '../lib/storage'
import { PolicyFlagsList, PolicyFullBreakdown, PolicyHighlightsGrid } from './PolicyAnalysisDetails'
import type { CookieCounts } from '../types/cookies'
import type { PolicyAnalyzeResponse } from '../types/policyAnalysis'
import type { DetectedTracker } from '../types/trackers'

/** Scrapes the policy server-side and has an LLM summarize its disclosures
 * — shared between the compact side-panel card and the full-page tab view,
 * differing only in default-expanded state and whether "open in new tab" is
 * offered (the full-page view is already the destination for that link). */
export function PolicyAiAnalysis({
  domain,
  policyUrl,
  trackers,
  cookieCounts,
  defaultExpanded = false,
  onOpenInNewTab,
}: {
  domain: string
  policyUrl: string
  trackers: DetectedTracker[]
  cookieCounts: CookieCounts
  defaultExpanded?: boolean
  onOpenInNewTab?: () => void
}) {
  const [status, setStatus] = useState<'checking' | 'idle' | 'loading' | 'error' | 'done'>('checking')
  const [error, setError] = useState('')
  const [analysis, setAnalysis] = useState<PolicyAnalyzeResponse | null>(null)
  const [expanded, setExpanded] = useState(defaultExpanded)

  // A card that was already analyzed elsewhere (the side panel, or a
  // previous visit to this same "open in new tab" page) should show that
  // result immediately rather than making the user re-click and re-wait.
  useEffect(() => {
    let cancelled = false
    getCachedPolicyAnalysis(policyUrl).then((cached) => {
      if (cancelled) return
      if (cached) {
        setAnalysis(cached)
        setStatus('done')
      } else {
        setStatus('idle')
      }
    })
    return () => {
      cancelled = true
    }
  }, [policyUrl])

  async function runAnalysis() {
    setStatus('loading')
    setError('')
    try {
      const response = await analyzePolicy(domain, policyUrl)
      setAnalysis(response)
      setStatus('done')
      saveCachedPolicyAnalysis(policyUrl, response).catch(() => {})
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Analysis failed')
      setStatus('error')
    }
  }

  if (status === 'checking') {
    return null
  }

  if (status === 'idle') {
    return (
      <div className="mt-3 border-t border-steel/25 pt-3">
        <button
          type="button"
          onClick={runAnalysis}
          className="w-full rounded-md bg-neutral-900 px-3 py-2 text-xs font-medium text-white hover:bg-neutral-800"
        >
          Analyze with AI
        </button>
        <p className="mt-1.5 text-[11px] text-neutral-500">
          Fetches the policy text on the server and asks a language model to summarize its disclosures.
          It never computes a score or a legal conclusion.
        </p>
      </div>
    )
  }

  if (status === 'loading') {
    return (
      <div className="mt-3 border-t border-steel/25 pt-3">
        <p className="text-sm text-neutral-500">Reading and analyzing the policy…</p>
      </div>
    )
  }

  if (status === 'error') {
    return (
      <div className="mt-3 border-t border-steel/25 pt-3">
        <p className="text-sm text-red-600">Could not analyze this policy: {error}</p>
        <button
          type="button"
          onClick={runAnalysis}
          className="mt-2 rounded-md border border-steel/30 bg-white px-2 py-1 text-xs font-medium text-neutral-900 hover:bg-steel-light"
        >
          Retry
        </button>
      </div>
    )
  }

  const sa = analysis!.structuredAnalysis
  const flags = derivePolicyFlags(sa, { trackers, cookieCounts })

  return (
    <div className="mt-3 border-t border-steel/25 pt-3">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">AI policy analysis</p>
        <span className="text-[11px] text-neutral-400">
          {analysis!.characterCount.toLocaleString()} chars{analysis!.analysisCached ? ' · cached' : ''}
        </span>
      </div>

      <div className="mt-2">
        <PolicyFlagsList flags={flags} />
      </div>

      <div className="mt-3">
        <PolicyHighlightsGrid analysis={sa} />
      </div>

      <div className="mt-3 flex items-center gap-3">
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          className="text-xs font-medium text-neutral-900 hover:text-golden"
        >
          {expanded ? 'Hide full breakdown' : 'Show full breakdown'}
        </button>
        <button
          type="button"
          onClick={runAnalysis}
          className="text-xs font-medium text-neutral-500 hover:underline"
        >
          Re-analyze
        </button>
        {onOpenInNewTab && (
          <button type="button" onClick={onOpenInNewTab} className="text-xs font-medium text-neutral-900 hover:text-golden">
            Open in new tab ↗
          </button>
        )}
      </div>

      {expanded && (
        <div className="mt-2">
          <PolicyFullBreakdown analysis={sa} />
        </div>
      )}
    </div>
  )
}
