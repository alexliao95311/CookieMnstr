import type { PolicyHistoryEvent } from '../types/history'

export function PolicyTimeline({ events }: { events: PolicyHistoryEvent[] }) {
  if (events.length === 0) {
    return (
      <p className="text-sm text-muted">
        No meaningful policy changes have been recorded yet. We compare structured policy fields between versions, not raw text.
      </p>
    )
  }

  return (
    <ol className="flex flex-col gap-4 border-l-2 border-steel/30 pl-4">
      {events.map((event) => (
        <li key={event.versionId}>
          <p className="text-xs font-semibold uppercase tracking-widest text-muted">
            {new Date(event.createdAt).toLocaleDateString()}
          </p>
          <ul className="mt-2 flex flex-col gap-2">
            {event.changes.map((change) => (
              <li key={`${event.versionId}-${change.fieldPath}`} className="info-panel">
                <p className="text-sm font-medium text-imperial">{change.title}</p>
                <p className="mt-1 text-sm text-muted">{change.description}</p>
              </li>
            ))}
          </ul>
          <a href={event.policyUrl} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs font-semibold text-imperial hover:underline">
            View Source Policy
          </a>
        </li>
      ))}
    </ol>
  )
}
