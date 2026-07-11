import { useState } from 'react'
import { ScoreCard } from '../components/ScoreCard'
import { ContributePanel } from '../components/ContributePanel'
import { CookieTable } from '../components/CookieTable'
import { TrackerList } from '../components/TrackerList'
import { WarningList } from '../components/WarningList'
import { analyzePolicy } from '../lib/api'
import { derivePolicyFlags } from '../lib/policyFlags'
import { useActiveScan } from '../lib/useActiveScan'
import type { CookieCounts, CookieScanResult } from '../types/cookies'
import type { DiscoveredPolicy, PolicyGroup } from '../types/policies'
import type { PolicyAnalyzeResponse, PolicyFieldClaim, PolicyFieldValue } from '../types/policyAnalysis'
import type { ConsentBannerFinding } from '../types/scans'
import type { DetectedTracker } from '../types/trackers'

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

const VALUE_BADGE_STYLES: Record<PolicyFieldValue, string> = {
  true: 'bg-blue-100 text-blue-800 border-blue-300',
  false: 'bg-neutral-100 text-neutral-600 border-neutral-300',
  unclear: 'bg-amber-100 text-amber-800 border-amber-300',
  not_mentioned: 'bg-neutral-50 text-neutral-400 border-neutral-200',
}

const VALUE_LABELS: Record<PolicyFieldValue, string> = {
  true: 'Yes',
  false: 'No',
  unclear: 'Unclear',
  not_mentioned: 'Not mentioned',
}

function ValueBadge({ value }: { value: PolicyFieldValue }) {
  return (
    <span className={`shrink-0 rounded-full border px-1.5 py-0.5 text-[10px] font-semibold ${VALUE_BADGE_STYLES[value]}`}>
      {VALUE_LABELS[value]}
    </span>
  )
}

function humanizeKey(key: string): string {
  const spaced = key.replace(/([A-Z])/g, ' $1').toLowerCase().trim()
  const capitalized = spaced.charAt(0).toUpperCase() + spaced.slice(1)
  return capitalized.replace(/\bai\b/i, 'AI')
}

function ClaimSection({ title, claims }: { title: string; claims: object }) {
  const entries = Object.entries(claims) as [string, PolicyFieldClaim][]
  return (
    <div>
      <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-neutral-500">{title}</p>
      <ul className="flex flex-col gap-1">
        {entries.map(([key, field]) => (
          <li
            key={key}
            className="flex items-center justify-between gap-2 rounded-md border border-neutral-100 px-2 py-1 text-xs"
          >
            <span className="text-neutral-700">{humanizeKey(key)}</span>
            <span className="flex items-center gap-1.5">
              {field.evidence && (
                <span className="max-w-[10rem] truncate text-neutral-400" title={field.evidence}>
                  “{field.evidence}”
                </span>
              )}
              <ValueBadge value={field.value} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function PolicyAiAnalysis({
  domain,
  policyUrl,
  trackers,
  cookieCounts,
}: {
  domain: string
  policyUrl: string
  trackers: DetectedTracker[]
  cookieCounts: CookieCounts
}) {
  const [status, setStatus] = useState<'idle' | 'loading' | 'error' | 'done'>('idle')
  const [error, setError] = useState('')
  const [analysis, setAnalysis] = useState<PolicyAnalyzeResponse | null>(null)
  const [expanded, setExpanded] = useState(false)

  async function runAnalysis() {
    setStatus('loading')
    setError('')
    try {
      const response = await analyzePolicy(domain, policyUrl)
      setAnalysis(response)
      setStatus('done')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Analysis failed')
      setStatus('error')
    }
  }

  if (status === 'idle') {
    return (
      <div className="mt-3 border-t border-neutral-200 pt-3">
        <button
          type="button"
          onClick={runAnalysis}
          className="w-full rounded-md bg-neutral-900 px-3 py-2 text-xs font-medium text-white hover:bg-neutral-700"
        >
          Analyze with AI
        </button>
        <p className="mt-1.5 text-[11px] text-neutral-400">
          Fetches the policy text on the server and asks a language model to summarize its disclosures.
          It never computes a score or a legal conclusion.
        </p>
      </div>
    )
  }

  if (status === 'loading') {
    return (
      <div className="mt-3 border-t border-neutral-200 pt-3">
        <p className="text-sm text-neutral-500">Reading and analyzing the policy…</p>
      </div>
    )
  }

  if (status === 'error') {
    return (
      <div className="mt-3 border-t border-neutral-200 pt-3">
        <p className="text-sm text-red-600">Could not analyze this policy: {error}</p>
        <button
          type="button"
          onClick={runAnalysis}
          className="mt-2 rounded-md border border-neutral-300 px-2 py-1 text-xs hover:bg-neutral-100"
        >
          Retry
        </button>
      </div>
    )
  }

  const sa = analysis!.structuredAnalysis
  const flags = derivePolicyFlags(sa, { trackers, cookieCounts })
  const highlights: [string, PolicyFieldClaim][] = [
    ['Advertising sharing', sa.dataSharing.advertisers],
    ['Sale of data', sa.dataSharing.saleOfData],
    ['Analytics usage', sa.dataUsage.analytics],
    ['AI / model training', sa.dataUsage.aiOrModelTraining],
    ['Data deletion right', sa.userRights.deletion],
    ['Retention period clarity', sa.other.retentionPeriodClarity],
  ]

  return (
    <div className="mt-3 border-t border-neutral-200 pt-3">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">AI policy analysis</p>
        <span className="text-[11px] text-neutral-400">
          {analysis!.characterCount.toLocaleString()} chars{analysis!.analysisCached ? ' · cached' : ''}
        </span>
      </div>

      <div className="mt-2 flex flex-col gap-2">
        {flags.length === 0 ? (
          <p className="text-sm text-neutral-500">No notable gaps were found by the analysis.</p>
        ) : (
          flags.map((flag) => (
            <div key={flag.id} className="rounded-md border border-amber-200 bg-amber-50 p-2">
              <p className="text-sm font-medium text-amber-900">{flag.summary}</p>
              <p className="mt-0.5 text-xs text-amber-700">{flag.detail}</p>
            </div>
          ))
        )}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        {highlights.map(([label, field]) => (
          <div key={label} className="rounded-md border border-neutral-200 p-2">
            <p className="text-[11px] text-neutral-500">{label}</p>
            <div className="mt-0.5">
              <ValueBadge value={field.value} />
            </div>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={() => setExpanded((value) => !value)}
        className="mt-3 text-xs font-medium text-blue-600 hover:underline"
      >
        {expanded ? 'Hide full breakdown' : 'Show full breakdown'}
      </button>

      {expanded && (
        <div className="mt-2 flex flex-col gap-3">
          <ClaimSection title="Data collected" claims={sa.dataCollected} />
          <ClaimSection title="Data usage" claims={sa.dataUsage} />
          <ClaimSection title="Data sharing" claims={sa.dataSharing} />
          <ClaimSection title="User rights" claims={sa.userRights} />
          <ClaimSection title="Other" claims={sa.other} />
        </div>
      )}
    </div>
  )
}

function PolicyGroupCard({
  label,
  group,
  aiAnalysis,
}: {
  label: string
  group: PolicyGroup
  aiAnalysis?: { domain: string; trackers: DetectedTracker[]; cookieCounts: CookieCounts }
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
  return (
    <div className="flex flex-col gap-3">
      {POLICY_GROUP_LABELS.map(([key, label]) => (
        <PolicyGroupCard
          key={key}
          label={label}
          group={policy[key]}
          aiAnalysis={key === 'privacyPolicy' ? { domain, trackers, cookieCounts } : undefined}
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
    </div>
  )
}
