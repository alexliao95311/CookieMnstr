import type { PolicyHistoryEvent } from '../types/history'

export function PolicyTimeline({ events }: { events: PolicyHistoryEvent[] }) {
  if (events.length === 0) {
    return (
      <p className="text-sm text-neutral-500">
        No meaningful policy changes have been recorded yet. We compare structured policy fields between versions, not raw text.
      </p>
    )
  }

  return (
    <ol className="flex flex-col gap-4 border-l border-neutral-200 pl-4">
      {events.map((event) => (
        <li key={event.versionId}>
          <p className="text-xs uppercase tracking-wide text-neutral-500">
            {new Date(event.createdAt).toLocaleDateString()}
          </p>
          <ul className="mt-2 flex flex-col gap-2">
            {event.changes.map((change) => (
              <li key={`${event.versionId}-${change.fieldPath}`} className="rounded-lg border border-neutral-200 bg-neutral-50 p-3">
                <p className="text-sm font-medium text-neutral-900">{change.title}</p>
                <p className="mt-1 text-sm text-neutral-600">{change.description}</p>
              </li>
            ))}
          </ul>
          <a href={event.policyUrl} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs text-blue-600 underline">
            View source policy
          </a>
        </li>
      ))}
    </ol>
  )
}
