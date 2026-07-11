import { Link } from 'react-router-dom'
import { DomainSearch } from '../components/DomainSearch'
import { EmptyState, ErrorState, LoadingState } from '../components/StatusMessage'
import { WebsiteCard } from '../components/WebsiteCard'
import { useHomePage } from '../hooks/useHomePage'

export function HomePage() {
  const home = useHomePage()

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <section className="rounded-2xl bg-white p-8 shadow-sm ring-1 ring-neutral-200">
        <p className="text-sm font-medium uppercase tracking-wide text-neutral-500">ConsentCheck public website</p>
        <h1 className="mt-2 text-4xl font-semibold tracking-tight">Understand how websites handle privacy</h1>
        <p className="mt-4 max-w-3xl text-neutral-600">
          CookieMnstr compares what a website stores, what trackers it loads, and what its privacy policy says.
          Profiles are evidence-backed and use neutral language such as “possible disclosure gap” — never legal conclusions.
        </p>
        <div className="mt-8 max-w-xl">
          <DomainSearch autoFocus />
        </div>
      </section>

      {home.isLoading && <div className="mt-10"><LoadingState label="Loading recent website activity…" /></div>}
      {home.isError && <div className="mt-10"><ErrorState message="Could not load homepage data from the API." /></div>}

      {home.data && (
        <div className="mt-10 grid gap-10 lg:grid-cols-2">
          <section>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-semibold">Recently analyzed</h2>
              <Link to="/rankings" className="text-sm text-blue-700 hover:underline">View all rankings</Link>
            </div>
            {home.data.recentlyAnalyzed.length === 0 ? (
              <EmptyState message="No websites have been scanned yet." />
            ) : (
              <div className="flex flex-col gap-3">
                {home.data.recentlyAnalyzed.map((website) => (
                  <WebsiteCard key={website.domain} website={website} />
                ))}
              </div>
            )}
          </section>

          <section>
            <h2 className="mb-4 text-xl font-semibold">Top ranked</h2>
            {home.data.topRanked.length === 0 ? (
              <EmptyState message="Rankings will appear after scans are submitted." />
            ) : (
              <div className="flex flex-col gap-3">
                {home.data.topRanked.map((website) => (
                  <WebsiteCard key={website.domain} website={website} />
                ))}
              </div>
            )}
          </section>

          <section className="lg:col-span-2">
            <h2 className="mb-4 text-xl font-semibold">Recently changed policies</h2>
            {home.data.recentPolicyChanges.length === 0 ? (
              <EmptyState message="No policy versions have been stored yet." />
            ) : (
              <ul className="grid gap-3 md:grid-cols-2">
                {home.data.recentPolicyChanges.map((change) => (
                  <li key={`${change.domain}-${change.changedAt}`} className="rounded-xl border border-neutral-200 bg-white p-4">
                    <div className="flex items-center justify-between gap-2">
                      <Link to={`/websites/${change.domain}`} className="font-medium hover:underline">
                        {change.displayName}
                      </Link>
                      {change.isDemo && <span className="text-xs text-violet-700">Demonstration data</span>}
                    </div>
                    <p className="mt-2 text-sm text-neutral-600">{change.summary}</p>
                    <p className="mt-2 text-xs text-neutral-500">
                      Updated {new Date(change.changedAt).toLocaleDateString()}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section>
            <h2 className="mb-4 text-xl font-semibold">Recently improved</h2>
            {home.data.recentlyImproved.length === 0 ? (
              <EmptyState message="No score improvements between consecutive scans yet." />
            ) : (
              <ul className="flex flex-col gap-3">
                {home.data.recentlyImproved.map((entry) => (
                  <li key={entry.domain} className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                    <Link to={`/websites/${entry.domain}`} className="font-medium text-emerald-900 hover:underline">
                      {entry.displayName}
                    </Link>
                    <p className="mt-1 text-sm text-emerald-800">
                      {entry.previousScore} → {entry.score} (+{entry.scoreChange})
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section>
            <h2 className="mb-4 text-xl font-semibold">Recently declined</h2>
            {home.data.recentlyDeclined.length === 0 ? (
              <EmptyState message="No score declines between consecutive scans yet." />
            ) : (
              <ul className="flex flex-col gap-3">
                {home.data.recentlyDeclined.map((entry) => (
                  <li key={entry.domain} className="rounded-xl border border-rose-200 bg-rose-50 p-4">
                    <Link to={`/websites/${entry.domain}`} className="font-medium text-rose-900 hover:underline">
                      {entry.displayName}
                    </Link>
                    <p className="mt-1 text-sm text-rose-800">
                      {entry.previousScore} → {entry.score} ({entry.scoreChange})
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  )
}
