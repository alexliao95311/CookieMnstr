import type { CookieSummary } from '../types/website'
import { EmptyState } from './StatusMessage'

export function CookieSummaryPanel({ summary }: { summary: CookieSummary | null }) {
  if (!summary) {
    return <EmptyState message="No cookie summary is available for this scan." />
  }

  const categories = Object.entries(summary.byCategory)

  return (
    <dl className="grid gap-4 sm:grid-cols-2">
      <div className="rounded-xl border border-steel/30 bg-card p-4">
        <dt className="text-sm text-ink/60">Total Cookies</dt>
        <dd className="mt-1 text-2xl font-bold text-imperial">{summary.total}</dd>
      </div>
      <div className="rounded-xl border border-steel/30 bg-card p-4">
        <dt className="text-sm text-ink/60">Third-Party Cookies</dt>
        <dd className="mt-1 text-2xl font-bold text-imperial">{summary.thirdPartyCount}</dd>
      </div>
      <div className="rounded-xl border border-steel/30 bg-card p-4 sm:col-span-2">
        <dt className="mb-2 text-sm text-ink/60">By Category</dt>
        <dd className="flex flex-wrap gap-2">
          {categories.map(([category, count]) => (
            <span key={category} className="rounded-full bg-surface px-3 py-1 text-sm font-medium capitalize text-imperial">
              {category}: {count}
            </span>
          ))}
        </dd>
      </div>
      <div className="rounded-xl border border-steel/30 bg-card p-4 sm:col-span-2">
        <dt className="text-sm text-ink/60">Cookies Persisting Over One Year</dt>
        <dd className="mt-1 text-lg font-bold text-imperial">{summary.persistentOverOneYearCount}</dd>
      </div>
    </dl>
  )
}
