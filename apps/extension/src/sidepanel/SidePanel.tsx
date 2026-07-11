import { useEffect, useState } from 'react'
import { OverviewPanel } from '../components/OverviewPanel'
import { InfoTip } from '../components/InfoTip'
import { CookieTable } from '../components/CookieTable'
import { PolicyAiAnalysis } from '../components/PolicyAiAnalysis'
import { TrackerList } from '../components/TrackerList'
import { ViewSelect } from '../components/ViewSelect'
import { WarningList } from '../components/WarningList'
import { useActiveScan } from '../lib/useActiveScan'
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
      <div className="info-panel animate-fade-up">
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-widest text-neutral-500">Consent banner</h2>
        <div className="flex items-center gap-3">
          <span className="h-2 w-2 shrink-0 rounded-full bg-steel/40" />
          <span className="min-w-0 flex-1 text-sm text-neutral-600">Banner detected</span>
          <span className="shrink-0 text-sm font-semibold text-neutral-500">No</span>
        </div>
        <p className="mt-2 text-sm text-neutral-500">No cookie consent banner was detected on this page.</p>
      </div>
    )
  }

  return (
    <div className="info-panel animate-fade-up min-w-0 overflow-hidden">
      <h2 className="mb-2 text-xs font-semibold uppercase tracking-widest text-neutral-500">Consent banner</h2>
      <ul className="flex min-w-0 flex-col">
        <li className="animate-slide-in flex items-center gap-3 border-b border-steel/25 py-2.5">
          <span className="h-2 w-2 shrink-0 rounded-full bg-golden animate-pulse-soft" />
          <span className="min-w-0 flex-1 text-sm text-neutral-600">Banner detected</span>
          <span className="shrink-0 text-sm font-semibold text-golden">Yes</span>
        </li>

        {consentBanner.actions.map((action, index) => (
          <li
            key={action.type}
            className="animate-slide-in flex min-w-0 items-center gap-3 border-b border-steel/25 py-2.5"
            style={{ animationDelay: `${80 + index * 50}ms` }}
          >
            <span className="h-2 w-2 shrink-0 rounded-full bg-steel/60" />
            <span className="min-w-0 flex-1 truncate text-sm text-neutral-600">{action.label}</span>
            <span className="shrink-0 text-xs capitalize text-neutral-500">{action.type.replace(/_/g, ' ')}</span>
          </li>
        ))}

        {consentBanner.warnings.length === 0 ? (
          <li className="py-2.5 text-sm text-neutral-500">No consent-banner warning signals were found.</li>
        ) : (
          consentBanner.warnings.map((warning, index) => (
            <li
              key={`${warning.type}-${index}`}
              className="animate-slide-in flex min-w-0 items-start justify-between gap-3 border-b border-steel/25 py-2.5 last:border-0"
              style={{ animationDelay: `${160 + index * 70}ms` }}
            >
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <span
                  className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                    warning.severity === 'high'
                      ? 'bg-orange-400 animate-pulse-soft'
                      : warning.severity === 'medium'
                        ? 'bg-amber-400'
                        : 'bg-steel/60'
                  }`}
                />
                <div className="min-w-0">
                  <p className="text-sm font-medium leading-snug text-neutral-900">{warning.explanation}</p>
                  <p className="mt-0.5 text-xs leading-snug text-neutral-500">{warning.evidence}</p>
                </div>
              </div>
              <span className={`shrink-0 text-xs font-semibold uppercase ${SEVERITY_COLORS[warning.severity]}`}>
                {warning.severity}
              </span>
            </li>
          ))
        )}
      </ul>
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
  animationDelayMs = 0,
}: {
  label: string
  group: PolicyGroup
  aiAnalysis?: { domain: string; trackers: DetectedTracker[]; cookieCounts: CookieCounts; onOpenInNewTab: () => void }
  animationDelayMs?: number
}) {
  const [copied, setCopied] = useState(false)

  if (!group.best) {
    return (
      <div className="info-panel animate-slide-in" style={{ animationDelay: `${animationDelayMs}ms` }}>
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
    <div className="info-panel animate-slide-in" style={{ animationDelay: `${animationDelayMs}ms` }}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-neutral-900">{label}</p>
        <span className="shrink-0 text-xs text-neutral-500">confidence {best.score}</span>
      </div>
      <p className="mt-1 truncate text-sm font-medium text-neutral-900" title={best.url}>
        {best.url}
      </p>
      <div className="mt-2 flex gap-2">
        <button
          type="button"
          onClick={copyUrl}
          className="rounded-md border border-steel/30 bg-white px-2.5 py-1 text-xs font-medium text-neutral-900 hover:bg-steel-light"
        >
          {copied ? 'Copied!' : 'Copy URL'}
        </button>
        <a
          href={best.url}
          target="_blank"
          rel="noreferrer"
          className="rounded-md bg-golden px-2.5 py-1 text-xs font-semibold text-neutral-900 hover:bg-golden-dark"
        >
          Open policy
        </a>
      </div>
      {group.candidates.length > 1 && (
        <p className="mt-2 text-xs text-neutral-500">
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
      {POLICY_GROUP_LABELS.map(([key, label], index) => (
        <PolicyGroupCard
          key={key}
          label={label}
          group={policy[key]}
          animationDelayMs={index * 80}
          aiAnalysis={{ domain, trackers, cookieCounts, onOpenInNewTab: openAllInNewTab }}
        />
      ))}
    </div>
  )
}

const COOKIE_STATS = [
  { label: 'Total', info: 'All cookies stored by this site in your browser.' },
  { label: 'Session', info: 'Cookies removed when you close the browser.' },
  { label: 'Persistent', info: 'Cookies that stay on your device after you leave.' },
  { label: '30+ days', info: 'Persistent cookies with an expiry over 30 days.' },
  { label: '1+ year', info: 'Persistent cookies with an expiry over one year.' },
] as const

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
  const values: Record<(typeof COOKIE_STATS)[number]['label'], number> = {
    Total: counts.total,
    Session: counts.sessionCount,
    Persistent: counts.persistentCount,
    '30+ days': counts.overThirtyDaysCount,
    '1+ year': counts.overOneYearCount,
  }

  return (
    <div className="flex min-w-0 flex-col gap-3 overflow-x-hidden">
      <div className="info-panel animate-fade-up min-w-0 overflow-hidden">
        {COOKIE_STATS.map((stat, index) => (
          <div
            key={stat.label}
            className="animate-slide-in group flex min-w-0 items-center gap-3 border-b border-steel/25 py-2.5 last:border-0"
            style={{ animationDelay: `${80 + index * 50}ms` }}
          >
            <span className="h-2 w-2 shrink-0 rounded-full bg-steel/60" />
            <span className="relative min-w-0 flex-1 truncate text-sm text-neutral-600">
              {stat.label}
              <InfoTip label={stat.label} text={stat.info} />
            </span>
            <span className="shrink-0 text-sm font-semibold tabular-nums text-neutral-900">
              {values[stat.label]}
            </span>
          </div>
        ))}
      </div>
      <CookieTable cookies={cookieScan.cookies} />
    </div>
  )
}

const TRACKER_STATS = [
  { label: 'Total', info: 'All third-party trackers detected on this page.' },
  { label: 'Analytics', info: 'Tools that measure visits, clicks, and site usage.' },
  { label: 'Advertising', info: 'Ad and marketing trackers that may build profiles.' },
  { label: 'Session recording', info: 'Tools that may record clicks, scrolls, and form input.' },
  { label: 'High risk', info: 'Trackers flagged as higher privacy risk in our database.' },
] as const

function TrackersPanel({ trackers }: { trackers: DetectedTracker[] }) {
  const values: Record<(typeof TRACKER_STATS)[number]['label'], number> = {
    Total: trackers.length,
    Analytics: trackers.filter((t) => t.category === 'analytics').length,
    Advertising: trackers.filter((t) => t.category === 'advertising').length,
    'Session recording': trackers.filter((t) => t.category === 'session_recording').length,
    'High risk': trackers.filter((t) => t.riskLevel === 'high').length,
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="info-panel animate-fade-up overflow-visible">
        {TRACKER_STATS.map((stat, index) => (
          <div
            key={stat.label}
            className="animate-slide-in group flex items-center gap-3 border-b border-steel/25 py-2.5 last:border-0"
            style={{ animationDelay: `${80 + index * 70}ms` }}
          >
            <span className="h-2 w-2 shrink-0 rounded-full bg-steel/60" />
            <span className="relative min-w-0 flex-1 overflow-visible text-sm text-neutral-600">
              {stat.label}
              <InfoTip label={stat.label} text={stat.info} />
            </span>
            <span className="shrink-0 text-sm font-semibold tabular-nums text-neutral-900">
              {values[stat.label]}
            </span>
          </div>
        ))}
      </div>
      <TrackerList trackers={trackers} />
    </div>
  )
}

type ViewId = 'overview' | 'cookies' | 'trackers' | 'policy' | 'warnings'

const VIEWS: { id: ViewId; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'cookies', label: 'Cookies' },
  { id: 'trackers', label: 'Trackers' },
  { id: 'policy', label: 'Policy' },
  { id: 'warnings', label: 'Warnings' },
]

export function SidePanel() {
  const { domain, result, loading, rescan } = useActiveScan()
  const [activeView, setActiveView] = useState<ViewId>('overview')

  useEffect(() => {
    setActiveView('overview')
  }, [domain])

  return (
    <div className="flex min-w-0 flex-col gap-4 overflow-x-visible p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <img
            src={chrome.runtime.getURL('logo.png')}
            alt=""
            className="h-10 w-10 shrink-0 object-contain"
            aria-hidden
          />
          <h1 className="truncate text-2xl font-bold">
            <span className="text-imperial">Cookie</span>
            <span className="text-golden">Mnstr</span>
          </h1>
        </div>
        <button
          type="button"
          onClick={rescan}
          className="shrink-0 rounded-lg bg-golden px-4 py-2 text-base font-semibold text-neutral-900 hover:bg-golden-dark"
        >
          Rescan
        </button>
      </div>

      {loading && <p className="text-sm text-neutral-500">Loading…</p>}

      {!loading && domain && !result && (
        <p className="text-sm text-neutral-500">No scan available yet for {domain}.</p>
      )}

      {!loading && domain && result && (
        <>
          <ViewSelect
            value={activeView}
            options={VIEWS}
            onChange={setActiveView}
            ariaLabel="View section"
          />

          <div key={activeView} className="animate-panel-in min-w-0">
            {activeView === 'overview' && <OverviewPanel result={result} domain={domain} />}

            {activeView === 'cookies' && <CookiesPanel cookieScan={result.cookieScan} />}

            {activeView === 'trackers' && <TrackersPanel trackers={result.trackers} />}

            {activeView === 'policy' && (
              <PolicyPanel
                policy={result.policy}
                domain={domain}
                trackers={result.trackers}
                cookieCounts={result.cookieScan.counts}
              />
            )}

            {activeView === 'warnings' && (
              <div className="flex min-w-0 flex-col gap-4 overflow-x-hidden">
                <ConsentBannerPanel consentBanner={result.consentBanner} />
                <WarningList deductions={result.score.deductions} />
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
