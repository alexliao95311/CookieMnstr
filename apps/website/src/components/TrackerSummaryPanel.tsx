import type { TrackerSummary } from '../types/website'
import { EmptyState } from './StatusMessage'

export function TrackerSummaryPanel({ trackers }: { trackers: TrackerSummary[] }) {
  if (trackers.length === 0) {
    return <EmptyState message="No trackers were detected during this scan." />
  }

  return (
    <ul className="divide-y divide-neutral-200 rounded-lg border border-neutral-200 bg-white">
      {trackers.map((tracker) => (
        <li key={tracker.id} className="flex items-center justify-between px-4 py-3 text-sm">
          <span className="font-medium text-neutral-900">{tracker.name}</span>
          <span className="capitalize text-neutral-500">{tracker.category}</span>
        </li>
      ))}
    </ul>
  )
}
