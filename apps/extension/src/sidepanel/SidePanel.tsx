import { useEffect, useState } from 'react'
import { ScoreCard } from '../components/ScoreCard'
import { CookieTable } from '../components/CookieTable'
import { TrackerList } from '../components/TrackerList'
import { WarningList } from '../components/WarningList'
import type { ScanResult } from '../types/scans'

function activeTabDomain(): Promise<string | null> {
  return new Promise((resolve) => {
    chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
      try {
        resolve(tab?.url ? new URL(tab.url).hostname : null)
      } catch {
        resolve(null)
      }
    })
  })
}

export function SidePanel() {
  const [domain, setDomain] = useState<string | null>(null)
  const [result, setResult] = useState<ScanResult | null>(null)
  const [loading, setLoading] = useState(true)

  function load() {
    setLoading(true)
    activeTabDomain().then((activeDomain) => {
      setDomain(activeDomain)
      if (!activeDomain) {
        setLoading(false)
        return
      }
      chrome.runtime.sendMessage({ type: 'GET_SCAN_RESULT', domain: activeDomain }, (response) => {
        setResult(response?.result ?? null)
        setLoading(false)
      })
    })
  }

  useEffect(() => {
    load()

    function onMessage(message: { type: string; domain?: string; result?: ScanResult }) {
      if (message.type === 'SCAN_RESULT_UPDATED' && message.domain === domain) {
        setResult(message.result ?? null)
      }
    }
    chrome.runtime.onMessage.addListener(onMessage)
    return () => chrome.runtime.onMessage.removeListener(onMessage)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function rescan() {
    if (!domain) return
    setLoading(true)
    chrome.runtime.sendMessage({ type: 'REQUEST_RESCAN', domain }, (response) => {
      setResult(response?.result ?? null)
      setLoading(false)
    })
  }

  return (
    <div className="flex flex-col gap-6 p-5">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold text-neutral-900">ConsentCheck report</h1>
        <button
          type="button"
          onClick={rescan}
          className="rounded-md border border-neutral-300 px-3 py-1 text-sm hover:bg-neutral-100"
        >
          Rescan
        </button>
      </div>

      {loading && <p className="text-sm text-neutral-500">Loading…</p>}

      {!loading && domain && result && (
        <>
          <ScoreCard score={result.score} domain={domain} />

          <section>
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-neutral-500">
              Warnings
            </h2>
            <WarningList deductions={result.score.deductions} />
          </section>

          <section>
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-neutral-500">
              Trackers
            </h2>
            <TrackerList trackers={result.trackers} />
          </section>

          <section>
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-neutral-500">
              Cookies
            </h2>
            <CookieTable cookies={result.cookies} />
          </section>

          <section>
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-neutral-500">
              Privacy policy
            </h2>
            {result.policy.best ? (
              <a
                href={result.policy.best.url}
                target="_blank"
                rel="noreferrer"
                className="text-sm text-blue-600 underline"
              >
                {result.policy.best.url}
              </a>
            ) : (
              <p className="text-sm text-neutral-500">No privacy policy link was discovered.</p>
            )}
          </section>
        </>
      )}

      {!loading && domain && !result && (
        <p className="text-sm text-neutral-500">No scan available yet for {domain}.</p>
      )}
    </div>
  )
}
