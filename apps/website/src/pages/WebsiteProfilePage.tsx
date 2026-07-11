import type { ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { BehaviorPolicyFindingCard } from '../components/BehaviorPolicyFindingCard'
import { CookieSummaryPanel } from '../components/CookieSummaryPanel'
import { DemoBadge } from '../components/DemoBadge'
import { GradeBadge } from '../components/GradeBadge'
import { PolicyTimeline } from '../components/PolicyTimeline'
import { PositivePracticeCard } from '../components/PositivePracticeCard'
import { ScoreBreakdown } from '../components/ScoreBreakdown'
import { ScoreHistoryChart } from '../components/ScoreHistoryChart'
import { TrackerSummaryPanel } from '../components/TrackerSummaryPanel'
import { ErrorState, LoadingState } from '../components/StatusMessage'
import { WarningCard } from '../components/WarningCard'
import { usePolicyHistory, useScoreHistory, useWebsiteProfile } from '../hooks/useWebsiteProfile'
import { formatCategoryRank } from '../lib/categoryRank'

function ProfileSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 text-lg font-semibold text-neutral-900">{title}</h2>
      {children}
    </section>
  )
}

export function WebsiteProfilePage() {
  const { domain = '' } = useParams<{ domain: string }>()
  const profile = useWebsiteProfile(domain)
  const scoreHistory = useScoreHistory(domain)
  const policyHistory = usePolicyHistory(domain)

  if (profile.isLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <LoadingState label={`Loading profile for ${domain}…`} />
      </div>
    )
  }

  if (profile.isError || !profile.data) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <ErrorState message={`No profile found for ${domain}. It may not have been scanned yet.`} />
        <Link to="/" className="mt-4 inline-block text-sm text-blue-700 hover:underline">Back to search</Link>
      </div>
    )
  }

  const website = profile.data
  const categoryRankText = website.categoryRank ? formatCategoryRank(website.categoryRank) : null

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <header className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-3xl font-semibold">{website.displayName}</h1>
              {website.isDemo && <DemoBadge />}
            </div>
            <p className="mt-1 text-neutral-500">{website.domain}</p>
            <p className="mt-2 text-sm capitalize text-neutral-600">Category: {website.category}</p>
            {categoryRankText && (
              <p className={`text-sm ${website.categoryRank?.isRankable ? 'text-neutral-600' : 'text-amber-700'}`}>
                {categoryRankText}
              </p>
            )}
          </div>
          <div className="flex items-center gap-3">
            <span className="text-4xl font-semibold">{website.score}</span>
            <GradeBadge grade={website.grade} />
          </div>
        </div>
        {website.scanContext && (
          <p className="mt-4 text-sm text-neutral-500">
            Last scanned {new Date(website.scanContext.scannedAt).toLocaleString()} · {website.scanContext.sourceLabel}
            {website.scanContext.extensionVersion ? ` (extension ${website.scanContext.extensionVersion})` : ''}
          </p>
        )}
      </header>

      <div className="mt-10 grid gap-10">
        <ProfileSection title="Score breakdown">
          <ScoreBreakdown breakdown={website.scoreBreakdown} />
        </ProfileSection>

        <ProfileSection title="Current warnings">
          {website.warnings.length === 0 ? (
            <p className="text-sm text-neutral-500">No behavioral warnings were generated for this scan.</p>
          ) : (
            <div className="flex flex-col gap-3">
              {website.warnings.map((warning) => (
                <WarningCard key={warning.id} warning={warning} />
              ))}
            </div>
          )}
        </ProfileSection>

        <ProfileSection title="Positive practices">
          {website.positivePractices.length === 0 ? (
            <p className="text-sm text-neutral-500">No positive practices were identified for this scan.</p>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {website.positivePractices.map((practice) => (
                <PositivePracticeCard key={practice.id} practice={practice} />
              ))}
            </div>
          )}
        </ProfileSection>

        <div className="grid gap-10 lg:grid-cols-2">
          <ProfileSection title="Cookie summary">
            <CookieSummaryPanel summary={website.cookieSummary} />
          </ProfileSection>
          <ProfileSection title="Tracker summary">
            <TrackerSummaryPanel trackers={website.trackers} />
          </ProfileSection>
        </div>

        <ProfileSection title="Behavior versus policy findings">
          {website.behaviorPolicyFindings.length === 0 ? (
            <p className="text-sm text-neutral-500">
              No behavior-versus-policy mismatches were recorded. Run a policy analysis and comparison to populate this section.
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              {website.behaviorPolicyFindings.map((finding) => (
                <BehaviorPolicyFindingCard key={finding.ruleId} finding={finding} />
              ))}
            </div>
          )}
        </ProfileSection>

        {(website.policySummary || website.policyUrl) && (
          <ProfileSection title="Policy summary">
            {website.policySummary && <p className="text-sm text-neutral-700">{website.policySummary}</p>}
            {website.policyUrl && (
              <a href={website.policyUrl} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm text-blue-700 underline">
                View original policy
              </a>
            )}
          </ProfileSection>
        )}

        <ProfileSection title="Score history">
          {scoreHistory.isError ? (
            <ErrorState message="Could not load score history." />
          ) : (
            <ScoreHistoryChart points={scoreHistory.data ?? []} />
          )}
        </ProfileSection>

        <ProfileSection title="Policy change timeline">
          {policyHistory.isError ? (
            <ErrorState message="Could not load policy history." />
          ) : (
            <PolicyTimeline events={policyHistory.data?.events ?? []} />
          )}
        </ProfileSection>
      </div>
    </div>
  )
}
