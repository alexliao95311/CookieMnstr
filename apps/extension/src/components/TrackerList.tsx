import type { DetectedTracker } from '../types/trackers'

export function TrackerList({ trackers }: { trackers: DetectedTracker[] }) {
  if (trackers.length === 0) {
    return <p className="text-sm text-neutral-500">No known trackers detected.</p>
  }

  return (
    <ul className="flex flex-col gap-2">
      {trackers.map((tracker) => (
        <li
          key={tracker.id}
          className="flex items-center justify-between rounded-md border border-neutral-200 px-3 py-2 text-sm"
        >
          <span className="font-medium text-neutral-900">{tracker.name}</span>
          <span className="capitalize text-neutral-500">{tracker.category.replace('_', ' ')}</span>
        </li>
      ))}
    </ul>
  )
}
