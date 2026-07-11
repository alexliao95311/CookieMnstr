import type { CookieSummary } from '../types/website'
import { EmptyState } from './StatusMessage'

export function CookieSummaryPanel({ summary }: { summary: CookieSummary | null }) {
  if (!summary) {
    return <EmptyState message="No cookie summary is available for this scan." />
  }

  const categories = Object.entries(summary.byCategory)

  return (
    <dl className="grid gap-3 sm:grid-cols-2">
      <div className="rounded-lg border border-neutral-200 bg-white p-4">
        <dt className="text-sm text-neutral-500">Total cookies</dt>
        <dd className="text-2xl font-semibold">{summary.total}</dd>
      </div>
      <div className="rounded-lg border border-neutral-200 bg-white p-4">
        <dt className="text-sm text-neutral-500">Third-party cookies</dt>
        <dd className="text-2xl font-semibold">{summary.thirdPartyCount}</dd>
      </div>
      <div className="rounded-lg border border-neutral-200 bg-white p-4 sm:col-span-2">
        <dt className="mb-2 text-sm text-neutral-500">By category</dt>
        <dd className="flex flex-wrap gap-2">
          {categories.map(([category, count]) => (
            <span key={category} className="rounded-full bg-neutral-100 px-3 py-1 text-sm capitalize">
              {category}: {count}
            </span>
          ))}
        </dd>
      </div>
      <div className="rounded-lg border border-neutral-200 bg-white p-4 sm:col-span-2">
        <dt className="text-sm text-neutral-500">Cookies persisting over one year</dt>
        <dd className="text-lg font-semibold">{summary.persistentOverOneYearCount}</dd>
      </div>
    </dl>
  )
}
