import { useParams } from 'react-router-dom'
import { GradeBadge } from '../components/GradeBadge'
import { ScoreBreakdown } from '../components/ScoreBreakdown'
import { ScoreHistoryChart } from '../components/ScoreHistoryChart'
import { PolicyTimeline } from '../components/PolicyTimeline'
import { WarningCard } from '../components/WarningCard'
import { usePolicyHistory, useScoreHistory, useWebsiteProfile } from '../hooks/useWebsiteProfile'

export function WebsiteProfilePage() {
  const { domain = '' } = useParams<{ domain: string }>()
  const profile = useWebsiteProfile(domain)
  const scoreHistory = useScoreHistory(domain)
  const policyHistory = usePolicyHistory(domain)

  if (profile.isLoading) {
    return <p className="mx-auto max-w-4xl px-4 py-12 text-sm text-neutral-500">Loading {domain}…</p>
  }

  if (profile.isError || !profile.data) {
    return (
      <p className="mx-auto max-w-4xl px-4 py-12 text-sm text-red-600">
        No profile found for {domain}. It may not have been scanned yet.
      </p>
    )
  }

  const website = profile.data

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-10 px-4 py-12">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-900">{website.displayName}</h1>
          <p className="text-sm text-neutral-500">{website.domain}</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-3xl font-semibold text-neutral-900">{website.score}</span>
          <GradeBadge grade={website.grade} />
        </div>
      </header>

      <section>
        <h2 className="mb-3 text-lg font-semibold text-neutral-900">Score breakdown</h2>
        <ScoreBreakdown breakdown={website.scoreBreakdown} />
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold text-neutral-900">Warnings</h2>
        <div className="flex flex-col gap-3">
          {website.warnings.length === 0 ? (
            <p className="text-sm text-neutral-500">No warnings were generated for this scan.</p>
          ) : (
            website.warnings.map((warning) => <WarningCard key={warning.id} warning={warning} />)
          )}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold text-neutral-900">Score history</h2>
        <ScoreHistoryChart points={scoreHistory.data ?? []} />
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold text-neutral-900">Policy history</h2>
        <PolicyTimeline versions={policyHistory.data ?? []} />
      </section>

      {website.policySummary && (
        <section>
          <h2 className="mb-3 text-lg font-semibold text-neutral-900">Policy summary</h2>
          <p className="text-sm text-neutral-700">{website.policySummary}</p>
          {website.policyUrl && (
            <a href={website.policyUrl} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm text-blue-600 underline">
              View original policy
            </a>
          )}
        </section>
      )}
    </div>
  )
}
