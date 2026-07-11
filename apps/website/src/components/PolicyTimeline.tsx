import type { PolicyHistoryEvent } from '../types/history'

export function PolicyTimeline({ events }: { events: PolicyHistoryEvent[] }) {
  if (events.length === 0) {
    return (
      <p className="text-sm text-ink/60">
        No meaningful policy changes have been recorded yet. We compare structured policy fields between versions, not raw text.
      </p>
    )
  }

  return (
    <ol className="flex flex-col gap-4 border-l border-steel/40 pl-4">
      {events.map((event) => (
        <li key={event.versionId}>
          <p className="text-xs font-semibold uppercase tracking-wide text-steel">
            {new Date(event.createdAt).toLocaleDateString()}
          </p>
          <ul className="mt-2 flex flex-col gap-2">
            {event.changes.map((change) => (
              <li key={`${event.versionId}-${change.fieldPath}`} className="rounded-xl border border-steel/25 bg-surface p-3">
                <p className="text-sm font-medium text-imperial">{change.title}</p>
                <p className="mt-1 text-sm text-ink/75">{change.description}</p>
              </li>
            ))}
          </ul>
          <a href={event.policyUrl} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs font-semibold text-imperial underline">
            View Source Policy
          </a>
        </li>
      ))}
    </ol>
  )
}
