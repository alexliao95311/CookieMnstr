import type { PolicyFlag } from '../lib/policyFlags'
import type { PolicyFieldClaim, PolicyFieldValue, StructuredPolicyAnalysis } from '../types/policyAnalysis'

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

export function ValueBadge({ value }: { value: PolicyFieldValue }) {
  return (
    <span className={`shrink-0 rounded-full border px-1.5 py-0.5 text-[10px] font-semibold ${VALUE_BADGE_STYLES[value]}`}>
      {VALUE_LABELS[value]}
    </span>
  )
}

export function PolicyFlagsList({ flags }: { flags: PolicyFlag[] }) {
  if (flags.length === 0) {
    return <p className="text-sm text-neutral-500">No notable gaps were found by the analysis.</p>
  }
  return (
    <div className="flex flex-col gap-2">
      {flags.map((flag) => (
        <div key={flag.id} className="rounded-md border border-amber-200 bg-amber-50 p-3">
          <p className="text-sm font-medium text-amber-900">{flag.summary}</p>
          <p className="mt-1 text-xs text-amber-700">{flag.detail}</p>
        </div>
      ))}
    </div>
  )
}

export function PolicyHighlightsGrid({ analysis }: { analysis: StructuredPolicyAnalysis }) {
  const highlights: [string, PolicyFieldClaim][] = [
    ['Advertising sharing', analysis.dataSharing.advertisers],
    ['Sale of data', analysis.dataSharing.saleOfData],
    ['Analytics usage', analysis.dataUsage.analytics],
    ['AI / model training', analysis.dataUsage.aiOrModelTraining],
    ['Data deletion right', analysis.userRights.deletion],
    ['Retention period clarity', analysis.other.retentionPeriodClarity],
  ]

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {highlights.map(([label, field]) => (
        <div key={label} className="rounded-md border border-steel/20 bg-white/70 p-2">
          <p className="text-[11px] text-neutral-500">{label}</p>
          <div className="mt-0.5">
            <ValueBadge value={field.value} />
          </div>
        </div>
      ))}
    </div>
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
            className="flex items-center justify-between gap-2 rounded-md border border-steel/15 bg-white/50 px-2 py-1 text-xs"
          >
            <span className="text-neutral-700">{humanizeKey(key)}</span>
            <span className="flex items-center gap-1.5">
              {field.evidence && (
                <span className="max-w-[10rem] truncate text-neutral-400 sm:max-w-sm" title={field.evidence}>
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

export function PolicyFullBreakdown({ analysis }: { analysis: StructuredPolicyAnalysis }) {
  return (
    <div className="flex flex-col gap-3">
      <ClaimSection title="Data collected" claims={analysis.dataCollected} />
      <ClaimSection title="Data usage" claims={analysis.dataUsage} />
      <ClaimSection title="Data sharing" claims={analysis.dataSharing} />
      <ClaimSection title="User rights" claims={analysis.userRights} />
      <ClaimSection title="Other" claims={analysis.other} />
    </div>
  )
}
