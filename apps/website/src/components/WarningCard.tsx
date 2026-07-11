import type { Warning } from '../types/website'

export function WarningCard({ warning }: { warning: Warning }) {
  return (
    <article className="rounded-lg border border-amber-200 bg-amber-50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-medium text-amber-950">{warning.summary}</h3>
        <span className="text-xs uppercase tracking-wide text-amber-700">{warning.confidence} confidence</span>
      </div>
      <p className="mt-2 text-sm text-amber-900">{warning.detail}</p>
      <p className="mt-2 text-xs capitalize text-amber-800">{warning.category.replaceAll('_', ' ')}</p>
    </article>
  )
}
