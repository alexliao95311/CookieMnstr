import type { TrackerSummary } from '../types/website'
import { EmptyState } from './StatusMessage'

export function TrackerSummaryPanel({ trackers }: { trackers: TrackerSummary[] }) {
  if (trackers.length === 0) {
    return <EmptyState message="No trackers were detected during this scan." />
  }

  return (
    <div className="info-panel !p-0">
      <h3 className="border-b border-steel/25 px-4 py-3 text-xs font-semibold uppercase tracking-widest text-muted">
        Detected
      </h3>
      <ul className="flex flex-col">
        {trackers.map((tracker) => (
          <li
            key={tracker.id}
            className="flex items-center justify-between gap-3 border-b border-steel/25 px-4 py-2.5 last:border-0"
          >
            <span className="min-w-0 truncate text-sm font-medium text-imperial">{tracker.name}</span>
            <span className="shrink-0 text-xs capitalize text-muted">{tracker.category}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
