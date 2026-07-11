import type { PolicyVersion } from '../types/history'

export function PolicyTimeline({ versions }: { versions: PolicyVersion[] }) {
  if (versions.length === 0) {
    return <p className="text-sm text-neutral-500">No policy changes have been recorded yet.</p>
  }

  return (
    <ol className="flex flex-col gap-4 border-l border-neutral-200 pl-4">
      {versions.map((version) => (
        <li key={version.id}>
          <p className="text-xs uppercase tracking-wide text-neutral-500">
            {new Date(version.effectiveAt).toLocaleDateString()}
          </p>
          <p className="text-sm text-neutral-900">{version.summary}</p>
          <a href={version.url} target="_blank" rel="noreferrer" className="text-xs text-blue-600 underline">
            View source
          </a>
        </li>
      ))}
    </ol>
  )
}
