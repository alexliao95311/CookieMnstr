import { useEffect, useState } from 'react'
import { ScoreCard } from '../components/ScoreCard'
import { CookieTable } from '../components/CookieTable'
import { TrackerList } from '../components/TrackerList'
import { WarningList } from '../components/WarningList'
import type { CookieScanResult } from '../types/cookies'
import type { DetectedTracker } from '../types/trackers'
import type { ScanResult } from '../types/scans'

function CookiesPanel({ cookieScan }: { cookieScan: CookieScanResult }) {
  if (cookieScan.status === 'permission_denied') {
    return (
      <p className="text-sm text-amber-700">
        CookieMnstr was denied permission to read cookies for this site.
      </p>
    )
  }

  if (cookieScan.status === 'error') {
    return (
      <p className="text-sm text-red-600">
        Could not read cookies for this site{cookieScan.error ? `: ${cookieScan.error}` : '.'}
      </p>
    )
  }

  if (cookieScan.cookies.length === 0) {
    return <p className="text-sm text-neutral-500">No cookies were found for this site.</p>
  }

  const { counts } = cookieScan
  const stats: [string, number][] = [
    ['Total', counts.total],
    ['Session', counts.sessionCount],
    ['Persistent', counts.persistentCount],
    ['Over 30 days', counts.overThirtyDaysCount],
    ['Over 1 year', counts.overOneYearCount],
    ['Secure', counts.secureCount],
    ['HttpOnly', counts.httpOnlyCount],
  ]

  return (
    <div className="flex flex-col gap-4">
      <dl className="grid grid-cols-3 gap-2 text-sm">
        {stats.map(([label, value]) => (
          <div key={label} className="rounded-md border border-neutral-200 p-2">
            <dt className="text-xs text-neutral-500">{label}</dt>
            <dd className="font-semibold text-neutral-900">{value}</dd>
          </div>
        ))}
      </dl>
      <CookieTable cookies={cookieScan.cookies} />
    </div>
  )
}

function TrackersPanel({ trackers }: { trackers: DetectedTracker[] }) {
  const stats: [string, number][] = [
    ['Total trackers', trackers.length],
    ['Analytics', trackers.filter((t) => t.category === 'analytics').length],
    ['Advertising', trackers.filter((t) => t.category === 'advertising').length],
    ['Session recording', trackers.filter((t) => t.category === 'session_recording').length],
    ['High risk', trackers.filter((t) => t.riskLevel === 'high').length],
  ]

  return (
    <div className="flex flex-col gap-4">
      <dl className="grid grid-cols-3 gap-2 text-sm">
        {stats.map(([label, value]) => (
          <div key={label} className="rounded-md border border-neutral-200 p-2">
            <dt className="text-xs text-neutral-500">{label}</dt>
            <dd className="font-semibold text-neutral-900">{value}</dd>
          </div>
        ))}
      </dl>
      <TrackerList trackers={trackers} />
    </div>
  )
}

type TabId = 'overview' | 'cookies' | 'trackers' | 'policy' | 'warnings'

const TABS: { id: TabId; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'cookies', label: 'Cookies' },
  { id: 'trackers', label: 'Trackers' },
  { id: 'policy', label: 'Policy' },
  { id: 'warnings', label: 'Warnings' },
]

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
  const [activeTab, setActiveTab] = useState<TabId>('overview')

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
    <div className="flex flex-col gap-4 p-5">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold text-neutral-900">CookieMnstr report</h1>
        <button
          type="button"
          onClick={rescan}
          className="rounded-md border border-neutral-300 px-3 py-1 text-sm hover:bg-neutral-100"
        >
          Rescan
        </button>
      </div>

      <div className="flex gap-1 border-b border-neutral-200">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium ${
              activeTab === tab.id
                ? 'border-neutral-900 text-neutral-900'
                : 'border-transparent text-neutral-500 hover:text-neutral-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading && <p className="text-sm text-neutral-500">Loading…</p>}

      {!loading && domain && !result && (
        <p className="text-sm text-neutral-500">No scan available yet for {domain}.</p>
      )}

      {!loading && domain && result && (
        <div>
          {activeTab === 'overview' && (
            <div className="flex flex-col gap-4">
              <ScoreCard score={result.score} domain={domain} />
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-md border border-neutral-200 p-3">
                  <dt className="text-neutral-500">Cookies</dt>
                  <dd className="text-lg font-semibold text-neutral-900">{result.cookieScan.counts.total}</dd>
                </div>
                <div className="rounded-md border border-neutral-200 p-3">
                  <dt className="text-neutral-500">Trackers</dt>
                  <dd className="text-lg font-semibold text-neutral-900">{result.trackers.length}</dd>
                </div>
                <div className="rounded-md border border-neutral-200 p-3">
                  <dt className="text-neutral-500">Consent banner</dt>
                  <dd className="text-lg font-semibold text-neutral-900">
                    {result.consentBanner.detected ? 'Detected' : 'Not detected'}
                  </dd>
                </div>
                <div className="rounded-md border border-neutral-200 p-3">
                  <dt className="text-neutral-500">Warnings</dt>
                  <dd className="text-lg font-semibold text-neutral-900">{result.score.deductions.length}</dd>
                </div>
              </dl>
            </div>
          )}

          {activeTab === 'cookies' && <CookiesPanel cookieScan={result.cookieScan} />}

          {activeTab === 'trackers' && <TrackersPanel trackers={result.trackers} />}

          {activeTab === 'policy' &&
            (result.policy.best ? (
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
            ))}

          {activeTab === 'warnings' && <WarningList deductions={result.score.deductions} />}
        </div>
      )}
    </div>
  )
}
