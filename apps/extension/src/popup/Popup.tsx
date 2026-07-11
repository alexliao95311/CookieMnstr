import { useEffect, useState } from 'react'
import { ContributePanel } from '../components/ContributePanel'
import { ScoreCard } from '../components/ScoreCard'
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

export function Popup() {
  const [domain, setDomain] = useState<string | null>(null)
  const [result, setResult] = useState<ScanResult | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    activeTabDomain().then((activeDomain) => {
      setDomain(activeDomain)
      if (!activeDomain) {
        setLoading(false)
        return
      }
      chrome.runtime.sendMessage(
        { type: 'GET_SCAN_RESULT', domain: activeDomain },
        (response) => {
          setResult(response?.result ?? null)
          setLoading(false)
        },
      )
    })
  }, [])

  function openSidePanel() {
    chrome.windows.getCurrent((window) => {
      if (window.id !== undefined) chrome.sidePanel.open({ windowId: window.id })
    })
  }

  return (
    <div className="flex w-80 flex-col gap-3 p-4">
      <h1 className="text-lg font-semibold text-neutral-900">CookieMnstr</h1>

      {loading && <p className="text-sm text-neutral-500">Scanning…</p>}

      {!loading && !domain && (
        <p className="text-sm text-neutral-500">Open a website to see its privacy scan.</p>
      )}

      {!loading && domain && !result && (
        <p className="text-sm text-neutral-500">No scan available yet for {domain}.</p>
      )}

      {!loading && domain && result && <ScoreCard score={result.score} domain={domain} />}

      <ContributePanel domain={domain} />

      <button
        type="button"
        onClick={openSidePanel}
        className="rounded-md bg-neutral-900 px-3 py-2 text-sm font-medium text-white hover:bg-neutral-700"
      >
        View full report
      </button>
    </div>
  )
}
