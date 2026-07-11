import type { TrackerSummary } from '../types/website'
import { EmptyState } from './StatusMessage'

export function TrackerSummaryPanel({ trackers }: { trackers: TrackerSummary[] }) {
  if (trackers.length === 0) {
    return <EmptyState message="No trackers were detected during this scan." />
  }

  return (
    <ul className="divide-y divide-steel/20 rounded-xl border border-steel/30 bg-card">
      {trackers.map((tracker) => (
        <li key={tracker.id} className="flex items-center justify-between px-4 py-3 text-sm">
          <span className="font-medium text-imperial">{tracker.name}</span>
          <span className="capitalize text-ink/60">{tracker.category}</span>
        </li>
      ))}
    </ul>
  )
}
