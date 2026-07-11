import type { DetectedTracker, TrackerRiskLevel } from '../types/trackers'

function formatLabel(value: string | undefined, fallback: string): string {
  return (value ?? fallback).replace(/_/g, ' ')
}

const RISK_COLORS: Record<TrackerRiskLevel, string> = {
  low: 'text-neutral-500',
  medium: 'text-amber-600',
  high: 'text-red-600',
}

export function TrackerList({ trackers }: { trackers: DetectedTracker[] }) {
  if (trackers.length === 0) {
    return <p className="text-sm text-neutral-500">No known trackers were detected on this page.</p>
  }

  return (
    <ul className="flex flex-col gap-2">
      {trackers.map((tracker) => (
        <li
          key={tracker.id}
          className="flex items-center justify-between rounded-md border border-neutral-200 px-3 py-2 text-sm"
        >
          <div>
            <p className="font-medium text-neutral-900">{tracker.provider}</p>
            <p className="text-xs text-neutral-500">
              {formatLabel(tracker.category, 'unknown')} · detected on page via{' '}
              {formatLabel(tracker.detectionMethod, 'unknown method')}
            </p>
          </div>
          <span
            className={`text-xs font-semibold uppercase ${RISK_COLORS[tracker.riskLevel] ?? RISK_COLORS.medium}`}
          >
            {tracker.riskLevel ?? 'medium'} risk
          </span>
        </li>
      ))}
    </ul>
  )
}
