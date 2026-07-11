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
    return (
      <div className="info-panel animate-fade-up">
        <p className="text-sm text-neutral-500">No known trackers were detected on this page.</p>
      </div>
    )
  }

  return (
    <div className="info-panel animate-fade-up overflow-visible" style={{ animationDelay: '0.2s' }}>
      <h2 className="mb-2 text-xs font-semibold uppercase tracking-widest text-neutral-500">Detected</h2>
      <ul className="flex flex-col">
        {trackers.map((tracker, index) => (
          <li
            key={tracker.id}
            className="animate-slide-in flex items-center justify-between gap-3 border-b border-steel/25 py-2.5 last:border-0"
            style={{ animationDelay: `${240 + index * 70}ms` }}
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-neutral-900">{tracker.provider}</p>
              <p className="text-xs text-neutral-500">
                {formatLabel(tracker.category, 'unknown')} · {formatLabel(tracker.detectionMethod, 'unknown')}
              </p>
            </div>
            <span
              className={`shrink-0 text-xs font-semibold uppercase ${RISK_COLORS[tracker.riskLevel] ?? RISK_COLORS.medium}`}
            >
              {tracker.riskLevel ?? 'medium'}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
