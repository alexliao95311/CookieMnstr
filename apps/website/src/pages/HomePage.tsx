import { useState } from 'react'
import { Link } from 'react-router-dom'
import { DomainSearch } from '../components/DomainSearch'
import { DashboardPanel } from '../components/DashboardPanel'
import { TabNav } from '../components/TabNav'
import { EmptyState, ErrorState, LoadingState } from '../components/StatusMessage'
import { WebsiteCard } from '../components/WebsiteCard'
import { useHomePage } from '../hooks/useHomePage'
import { useRecentVisits } from '../hooks/useRecentVisits'
import { GradeBadge } from '../components/GradeBadge'
import type { Grade } from '../types/website'

type DashboardTab = 'overview' | 'activity' | 'rankings' | 'trends'

const TABS: { id: DashboardTab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'activity', label: 'Activity' },
  { id: 'rankings', label: 'Rankings' },
  { id: 'trends', label: 'Trends' },
]

export function HomePage() {
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview')
  const home = useHomePage()
  const { visits, clear } = useRecentVisits()

  return (
    <div className="w-full px-6 py-12 sm:px-10 lg:px-14">
      <section className="mx-auto flex w-full max-w-2xl flex-col items-center text-center">
        <img src="/logo.png" alt="" className="mb-4 h-16 w-16 object-contain" />
        <h1 className="text-3xl font-semibold tracking-tight text-imperial sm:text-4xl">
          Check Any Website&apos;s Privacy
        </h1>
        <p className="mt-3 text-muted">Cookies, trackers, consent banners, and policies — in one scan.</p>
        <div className="mt-8 w-full">
          <DomainSearch autoFocus large />
        </div>
      </section>

      {visits.length > 0 && (
        <section className="mt-14">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-medium text-muted">Recently Visited</h2>
            <button type="button" onClick={clear} className="text-sm text-muted hover:text-imperial">
              Clear
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
            {visits.map((visit) => (
              <Link
                key={visit.domain}
                to={`/websites/${visit.domain}`}
                className="group flex items-center justify-between rounded-lg border border-border bg-card px-4 py-3 transition hover:border-imperial/25"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-imperial group-hover:underline">{visit.displayName}</p>
                  <p className="truncate text-xs text-muted">{visit.domain}</p>
                </div>
                <div className="ml-3 flex shrink-0 items-center gap-2">
                  <span className="text-sm font-semibold text-imperial">{visit.score}</span>
                  <GradeBadge grade={visit.grade as Grade} />
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <div className="mt-14">
        <TabNav tabs={TABS} active={activeTab} onChange={setActiveTab} label="Dashboard sections" />
      </div>

      {home.isLoading && (
        <div className="mt-8">
          <LoadingState label="Loading…" />
        </div>
      )}
      {home.isError && (
        <div className="mt-8">
          <ErrorState message="Could not load dashboard." />
        </div>
      )}

      {home.data && (
        <div className="mt-8 space-y-4">
          {activeTab === 'overview' && (
            <>
              <div className="grid gap-3 sm:grid-cols-3">
                <StatCard label="Scanned" value={home.data.recentlyAnalyzed.length} />
                <StatCard label="Ranked" value={home.data.topRanked.length} />
                <StatCard label="Policy Updates" value={home.data.recentPolicyChanges.length} />
              </div>
              <DashboardPanel title="Recent Scans">
                {home.data.recentlyAnalyzed.length === 0 ? (
                  <EmptyState message="No scans yet. Search a domain above." />
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {home.data.recentlyAnalyzed.slice(0, 4).map((website) => (
                      <WebsiteCard key={website.domain} website={website} />
                    ))}
                  </div>
                )}
              </DashboardPanel>
            </>
          )}

          {activeTab === 'activity' && (
            <>
              <DashboardPanel title="Recently Scanned">
                {home.data.recentlyAnalyzed.length === 0 ? (
                  <EmptyState message="No scans yet." />
                ) : (
                  <div className="flex flex-col gap-2">
                    {home.data.recentlyAnalyzed.map((website) => (
                      <WebsiteCard key={website.domain} website={website} />
                    ))}
                  </div>
                )}
              </DashboardPanel>
              <DashboardPanel title="Policy Changes" defaultOpen={false}>
                {home.data.recentPolicyChanges.length === 0 ? (
                  <EmptyState message="No policy changes yet." />
                ) : (
                  <ul className="grid gap-2 md:grid-cols-2">
                    {home.data.recentPolicyChanges.map((change) => (
                      <li key={`${change.domain}-${change.changedAt}`} className="rounded-lg border border-border p-4">
                        <Link to={`/websites/${change.domain}`} className="text-sm font-medium text-imperial hover:underline">
                          {change.displayName}
                        </Link>
                        <p className="mt-1 text-sm text-muted">{change.summary}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </DashboardPanel>
            </>
          )}

          {activeTab === 'rankings' && (
            <DashboardPanel title="Top Sites">
              <Link to="/rankings" className="mb-4 inline-block text-sm font-medium text-imperial hover:underline">
                Full Rankings →
              </Link>
              {home.data.topRanked.length === 0 ? (
                <EmptyState message="No rankings yet." />
              ) : (
                <div className="flex flex-col gap-2">
                  {home.data.topRanked.map((website) => (
                    <WebsiteCard key={website.domain} website={website} />
                  ))}
                </div>
              )}
            </DashboardPanel>
          )}

          {activeTab === 'trends' && (
            <div className="grid gap-4 lg:grid-cols-2">
              <DashboardPanel title="Improved">
                {home.data.recentlyImproved.length === 0 ? (
                  <EmptyState message="No improvements yet." />
                ) : (
                  <TrendList entries={home.data.recentlyImproved} positive />
                )}
              </DashboardPanel>
              <DashboardPanel title="Declined">
                {home.data.recentlyDeclined.length === 0 ? (
                  <EmptyState message="No declines yet." />
                ) : (
                  <TrendList entries={home.data.recentlyDeclined} />
                )}
              </DashboardPanel>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-border bg-card px-5 py-4 text-center">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-imperial">{value}</p>
    </div>
  )
}

function TrendList({
  entries,
  positive = false,
}: {
  entries: { domain: string; displayName: string; previousScore: number; score: number; scoreChange: number }[]
  positive?: boolean
}) {
  return (
    <ul className="flex flex-col gap-2">
      {entries.map((entry) => (
        <li
          key={entry.domain}
          className={`rounded-lg border p-4 ${positive ? 'border-border bg-surface/50' : 'border-rust/15 bg-rust/5'}`}
        >
          <Link
            to={`/websites/${entry.domain}`}
            className={`text-sm font-medium hover:underline ${positive ? 'text-imperial' : 'text-rust'}`}
          >
            {entry.displayName}
          </Link>
          <p className="mt-1 text-sm text-muted">
            {entry.previousScore} → {entry.score} ({positive ? '+' : ''}{entry.scoreChange})
          </p>
        </li>
      ))}
    </ul>
  )
}
