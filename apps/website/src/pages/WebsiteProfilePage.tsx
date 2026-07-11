import type { ReactNode } from 'react'
import { useEffect, useState } from 'react'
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
import { TabNav } from '../components/TabNav'
import { VisitWebsiteButton } from '../components/VisitWebsiteButton'
import { WarningCard } from '../components/WarningCard'
import { usePolicyHistory, useScoreHistory, useWebsiteProfile } from '../hooks/useWebsiteProfile'
import { useRecentVisits } from '../hooks/useRecentVisits'
import { formatCategoryRank } from '../lib/categoryRank'

type ProfileTab = 'overview' | 'tracking' | 'policy' | 'history'

const TABS: { id: ProfileTab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'tracking', label: 'Cookies & Trackers' },
  { id: 'policy', label: 'Policy' },
  { id: 'history', label: 'History' },
]

export function WebsiteProfilePage() {
  const { domain = '' } = useParams<{ domain: string }>()
  const [activeTab, setActiveTab] = useState<ProfileTab>('overview')
  const profile = useWebsiteProfile(domain)
  const hasProfile = Boolean(profile.data)
  const scoreHistory = useScoreHistory(domain, hasProfile)
  const policyHistory = usePolicyHistory(domain, hasProfile)
  const { recordVisit } = useRecentVisits()

  useEffect(() => {
    if (profile.data) {
      recordVisit({
        domain: profile.data.domain,
        displayName: profile.data.displayName,
        score: profile.data.score,
        grade: profile.data.grade,
      })
    }
  }, [profile.data, recordVisit])

  if (profile.isLoading) {
    return (
      <div className="w-full px-6 py-12 sm:px-10 lg:px-14">
        <LoadingState label={`Scanning ${domain}…`} />
        <p className="mt-2 text-sm text-muted">Opening the live site in a fresh browser session.</p>
      </div>
    )
  }

  if (profile.isError || !profile.data) {
    const message = profile.error instanceof Error
      ? profile.error.message
      : `Could not scan ${domain}.`
    return (
      <div className="w-full px-6 py-12 sm:px-10 lg:px-14">
        <ErrorState message={message} />
        <Link to="/" className="mt-4 inline-block text-sm font-semibold text-imperial hover:underline">
          ← Back to Dashboard
        </Link>
      </div>
    )
  }

  const website = profile.data
  const categoryRankText = website.categoryRank ? formatCategoryRank(website.categoryRank) : null

  return (
    <div className="w-full px-6 py-12 sm:px-10 lg:px-14">
      <Link to="/" className="text-sm text-muted transition hover:text-imperial">
        ← Back to Dashboard
      </Link>

      <header className="mt-4 rounded-lg border border-border bg-card p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold text-imperial sm:text-3xl">{website.displayName}</h1>
              {website.isDemo && <DemoBadge />}
            </div>
            <p className="mt-1 text-sm text-muted">{website.domain}</p>
            <p className="mt-2 text-sm capitalize text-muted">Category: {website.category}</p>
            {categoryRankText && (
              <p className={`mt-1 text-sm ${website.categoryRank?.isRankable ? 'text-muted' : 'text-rust'}`}>
                {categoryRankText}
              </p>
            )}
          </div>
          <div className="flex flex-col items-stretch gap-3 sm:items-end">
            <VisitWebsiteButton domain={website.domain} />
            <div className="flex items-center justify-end gap-3 rounded-lg border border-border bg-surface/50 px-4 py-3">
              <span className="text-3xl font-semibold text-imperial">{website.score}</span>
              <GradeBadge grade={website.grade} />
            </div>
          </div>
        </div>
        {website.scanContext && (
          <p className="mt-4 text-sm text-muted">
            Last Scanned {new Date(website.scanContext.scannedAt).toLocaleString()} · {website.scanContext.sourceLabel}
            {website.scanContext.extensionVersion ? ` (Extension ${website.scanContext.extensionVersion})` : ''}
          </p>
        )}
      </header>

      <div className="mt-10">
        <TabNav tabs={TABS} active={activeTab} onChange={setActiveTab} label="Profile sections" />
      </div>

      <div className="mt-8">
        {activeTab === 'overview' && (
          <div className="space-y-8">
            <ProfileSection title="Score Breakdown">
              <ScoreBreakdown breakdown={website.scoreBreakdown} />
            </ProfileSection>
            <ProfileSection title="Current Warnings">
              {website.warnings.length === 0 ? (
                <p className="text-sm text-ink/60">No behavioral warnings were generated for this scan.</p>
              ) : (
                <div className="flex flex-col gap-3">
                  {website.warnings.map((warning) => (
                    <WarningCard key={warning.id} warning={warning} />
                  ))}
                </div>
              )}
            </ProfileSection>
            <ProfileSection title="Positive Practices">
              {website.positivePractices.length === 0 ? (
                <p className="text-sm text-ink/60">No positive practices were identified for this scan.</p>
              ) : (
                <div className="grid gap-3 md:grid-cols-2">
                  {website.positivePractices.map((practice) => (
                    <PositivePracticeCard key={practice.id} practice={practice} />
                  ))}
                </div>
              )}
            </ProfileSection>
          </div>
        )}

        {activeTab === 'tracking' && (
          <div className="grid gap-8 lg:grid-cols-2">
            <ProfileSection title="Cookie Summary">
              <CookieSummaryPanel summary={website.cookieSummary} />
            </ProfileSection>
            <ProfileSection title="Tracker Summary">
              <TrackerSummaryPanel trackers={website.trackers} />
            </ProfileSection>
            <div className="lg:col-span-2">
              <ProfileSection title="Behavior vs. Policy Findings">
                {website.behaviorPolicyFindings.length === 0 ? (
                  <p className="text-sm text-ink/60">
                    No behavior-versus-policy mismatches were recorded.
                  </p>
                ) : (
                  <div className="flex flex-col gap-3">
                    {website.behaviorPolicyFindings.map((finding) => (
                      <BehaviorPolicyFindingCard key={finding.ruleId} finding={finding} />
                    ))}
                  </div>
                )}
              </ProfileSection>
            </div>
          </div>
        )}

        {activeTab === 'policy' && (
          <div className="space-y-8">
            {(website.policySummary || website.policyUrl) ? (
              <ProfileSection title="Policy Summary">
                {website.policySummary && <p className="text-sm text-ink/80">{website.policySummary}</p>}
                {website.policyUrl && (
                  <a
                    href={website.policyUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-block text-sm font-semibold text-imperial underline"
                  >
                    View Original Policy
                  </a>
                )}
              </ProfileSection>
            ) : (
              <p className="text-sm text-ink/60">No policy summary is available for this scan.</p>
            )}
            <ProfileSection title="Policy Change Timeline">
              {policyHistory.isError ? (
                <ErrorState message="Could not load policy history." />
              ) : (
                <PolicyTimeline events={policyHistory.data?.events ?? []} />
              )}
            </ProfileSection>
          </div>
        )}

        {activeTab === 'history' && (
          <ProfileSection title="Score History">
            {scoreHistory.isError ? (
              <ErrorState message="Could not load score history." />
            ) : (
              <ScoreHistoryChart points={scoreHistory.data ?? []} />
            )}
          </ProfileSection>
        )}
      </div>
    </div>
  )
}

function ProfileSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 text-base font-semibold text-imperial">{title}</h2>
      {children}
    </section>
  )
}
