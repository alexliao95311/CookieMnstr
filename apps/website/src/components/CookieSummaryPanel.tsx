import type { CookieSummary } from '../types/website'
import { EmptyState } from './StatusMessage'

export function CookieSummaryPanel({ summary }: { summary: CookieSummary | null }) {
  if (!summary) {
    return <EmptyState message="No cookie summary is available for this scan." />
  }

  const categories = Object.entries(summary.byCategory)
  const stats = [
    { label: 'Total Cookies', value: summary.total },
    { label: 'Third-Party Cookies', value: summary.thirdPartyCount },
    { label: 'Over 1 Year', value: summary.persistentOverOneYearCount },
  ]

  return (
    <div className="flex flex-col gap-3">
      <div className="info-panel">
        {stats.map((stat, index) => (
          <div
            key={stat.label}
            className={`flex items-center gap-3 py-2 ${index < stats.length - 1 ? 'border-b border-steel/25' : ''}`}
          >
            <span className="h-2 w-2 shrink-0 rounded-full bg-steel/60" />
            <span className="min-w-0 flex-1 text-sm text-muted">{stat.label}</span>
            <span className="shrink-0 text-sm font-semibold tabular-nums text-imperial">{stat.value}</span>
          </div>
        ))}
      </div>
      {categories.length > 0 && (
        <div className="info-panel">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted">By Category</h3>
          <div className="flex flex-wrap gap-2">
            {categories.map(([category, count]) => (
              <span key={category} className="rounded-full bg-page px-3 py-1 text-sm font-medium capitalize text-imperial">
                {category}: {count}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
