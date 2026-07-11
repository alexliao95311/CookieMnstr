import { useState } from 'react'
import { ScoreCard } from '../components/ScoreCard'
import { ContributePanel } from '../components/ContributePanel'
import { NextStepsPanel } from '../components/NextStepsPanel'
import { CookieTable } from '../components/CookieTable'
import { PolicyAiAnalysis } from '../components/PolicyAiAnalysis'
import { TrackerList } from '../components/TrackerList'
import { WarningList } from '../components/WarningList'
import { useActiveScan } from '../lib/useActiveScan'
import { generateNextSteps } from '../lib/nextSteps'
import type { CookieCounts, CookieScanResult } from '../types/cookies'
import type { DiscoveredPolicy, PolicyGroup } from '../types/policies'
import type { ConsentBannerFinding } from '../types/scans'
import type { DetectedTracker } from '../types/trackers'

/** Opens a dedicated full-page tab that can analyze all 4 discovered policy
 * links at once (more room than the side panel's compact cards). */
function openFullAnalysisPage(domain: string, groups: { label: string; url: string }[]): void {
  const params = new URLSearchParams({ domain, groups: JSON.stringify(groups) })
  chrome.tabs.create({ url: chrome.runtime.getURL(`analysis.html?${params.toString()}`) })
}

const SEVERITY_COLORS: Record<ConsentBannerFinding['warnings'][number]['severity'], string> = {
  low: 'text-neutral-500',
  medium: 'text-amber-600',
  high: 'text-red-600',
}

function ConsentBannerPanel({ consentBanner }: { consentBanner: ConsentBannerFinding }) {
  if (!consentBanner.detected) {
    return (
      <p className="text-sm text-neutral-500">
        No cookie consent banner was detected on this page.
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {consentBanner.actions.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {consentBanner.actions.map((action) => (
            <span
              key={action.type}
              className="rounded-full border border-neutral-300 px-2 py-0.5 text-xs text-neutral-600"
            >
              {action.label}
            </span>
          ))}
        </div>
      )}

      {consentBanner.warnings.length === 0 ? (
        <p className="text-sm text-neutral-500">No consent-banner warning signals were found.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {consentBanner.warnings.map((warning, index) => (
            <li key={`${warning.type}-${index}`} className="rounded-md border border-neutral-200 p-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="font-medium text-neutral-900">{warning.explanation}</span>
                <span className={`text-xs font-semibold uppercase ${SEVERITY_COLORS[warning.severity]}`}>
                  {warning.severity}
                </span>
              </div>
              <p className="mt-1 text-xs text-neutral-500">{warning.evidence}</p>
              <p className="mt-1 text-xs uppercase tracking-wide text-neutral-400">
                Confidence: {warning.confidence}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

const POLICY_GROUP_LABELS: [keyof DiscoveredPolicy, string][] = [
  ['privacyPolicy', 'Privacy policy'],
  ['cookiePolicy', 'Cookie policy'],
  ['privacyChoices', 'Privacy choices / do not sell'],
  ['terms', 'Terms'],
]

function PolicyGroupCard({
  label,
  group,
  aiAnalysis,
}: {
  label: string
  group: PolicyGroup
  aiAnalysis?: { domain: string; trackers: DetectedTracker[]; cookieCounts: CookieCounts; onOpenInNewTab: () => void }
}) {
  const [copied, setCopied] = useState(false)

  if (!group.best) {
    return (
      <div className="rounded-md border border-neutral-200 p-3">
        <p className="text-sm font-medium text-neutral-900">{label}</p>
        <p className="mt-1 text-sm text-neutral-500">No link was discovered on this page.</p>
      </div>
    )
  }

  const { best } = group

  async function copyUrl() {
    try {
      await navigator.clipboard.writeText(best.url)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // Clipboard access can fail silently in some contexts; nothing to recover.
    }
  }

  return (
    <div className="rounded-md border border-neutral-200 p-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-neutral-900">{label}</p>
        <span className="text-xs text-neutral-500">confidence {best.score}</span>
      </div>
      <p className="mt-1 truncate text-sm text-blue-600" title={best.url}>
        {best.url}
      </p>
      <p className="mt-1 text-xs text-neutral-500">
        Link text: "{best.text}" · {best.reason}
      </p>
      <div className="mt-2 flex gap-2">
        <button
          type="button"
          onClick={copyUrl}
          className="rounded-md border border-neutral-300 px-2 py-1 text-xs hover:bg-neutral-100"
        >
          {copied ? 'Copied!' : 'Copy URL'}
        </button>
        <a
          href={best.url}
          target="_blank"
          rel="noreferrer"
          className="rounded-md border border-neutral-300 px-2 py-1 text-xs hover:bg-neutral-100"
        >
          Open policy
        </a>
      </div>
      {group.candidates.length > 1 && (
        <p className="mt-2 text-xs text-neutral-400">
          {group.candidates.length - 1} other candidate link(s) found for this category.
        </p>
      )}
      {aiAnalysis && (
        <PolicyAiAnalysis
          domain={aiAnalysis.domain}
          policyUrl={best.url}
          trackers={aiAnalysis.trackers}
          cookieCounts={aiAnalysis.cookieCounts}
          onOpenInNewTab={aiAnalysis.onOpenInNewTab}
        />
      )}
    </div>
  )
}

function PolicyPanel({
  policy,
  domain,
  trackers,
  cookieCounts,
}: {
  policy: DiscoveredPolicy
  domain: string
  trackers: DetectedTracker[]
  cookieCounts: CookieCounts
}) {
  function openAllInNewTab() {
    const groups = POLICY_GROUP_LABELS.filter(([key]) => policy[key].best).map(([key, label]) => ({
      label,
      url: policy[key].best!.url,
    }))
    openFullAnalysisPage(domain, groups)
  }

  return (
    <div className="flex flex-col gap-3">
      {POLICY_GROUP_LABELS.map(([key, label]) => (
        <PolicyGroupCard
          key={key}
          label={label}
          group={policy[key]}
          aiAnalysis={{ domain, trackers, cookieCounts, onOpenInNewTab: openAllInNewTab }}
        />
      ))}
    </div>
  )
}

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

export function SidePanel() {
  const { domain, result, loading, rescan } = useActiveScan()
  const [activeTab, setActiveTab] = useState<TabId>('overview')

  return (
    <div className="min-h-screen bg-page text-ink">
      <header className="sticky top-0 z-10 border-b border-border bg-card/95 px-5 py-4 backdrop-blur-sm">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <img src="/logo.png" alt="" className="h-10 w-10 object-contain" />
          <div>
            <h1 className="text-base font-semibold tracking-tight text-imperial">CookieMnstr</h1>
            <p className="text-xs text-muted">Privacy report{domain ? ` · ${domain}` : ''}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={rescan}
          className="rounded-lg border border-imperial/20 px-3 py-1.5 text-sm font-medium text-imperial hover:border-imperial/40 hover:bg-surface"
        >
          Rescan
        </button>
      </div>
      </header>

      <div className="flex gap-1 overflow-x-auto border-b border-border bg-surface/60 px-5 pt-2">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`-mb-px whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium ${
              activeTab === tab.id
                ? 'border-golden text-imperial'
                : 'border-transparent text-neutral-500 hover:text-neutral-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <main className="p-5">

      {loading && <p className="text-sm text-neutral-500">Loading…</p>}

      {!loading && domain && !result && (
        <p className="text-sm text-neutral-500">No scan available yet for {domain}.</p>
      )}

      {!loading && domain && result && (
        <div>
          {activeTab === 'overview' && (
            <div className="flex flex-col gap-4">
              <ScoreCard score={result.score} domain={domain} />
              <ContributePanel domain={domain} />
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
              <NextStepsPanel steps={generateNextSteps(result)} />
            </div>
          )}

          {activeTab === 'cookies' && <CookiesPanel cookieScan={result.cookieScan} />}

          {activeTab === 'trackers' && <TrackersPanel trackers={result.trackers} />}

          {activeTab === 'policy' && (
            <PolicyPanel
              policy={result.policy}
              domain={domain}
              trackers={result.trackers}
              cookieCounts={result.cookieScan.counts}
            />
          )}

          {activeTab === 'warnings' && (
            <div className="flex flex-col gap-6">
              <section>
                <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-neutral-500">
                  Consent banner
                </h2>
                <ConsentBannerPanel consentBanner={result.consentBanner} />
              </section>
              <section>
                <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-neutral-500">
                  Score deductions
                </h2>
                <WarningList deductions={result.score.deductions} />
              </section>
            </div>
          )}
        </div>
      )}
      </main>
    </div>
  )
}
