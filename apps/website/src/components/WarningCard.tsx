import type { Warning } from '../types/website'

export function WarningCard({ warning }: { warning: Warning }) {
  return (
    <article className="info-panel">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 items-start gap-3">
          <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-orange-400" />
          <h3 className="font-medium text-imperial">{warning.summary}</h3>
        </div>
        <span className="shrink-0 text-xs font-semibold uppercase text-amber-700">
          {warning.confidence}
        </span>
      </div>
      <p className="mt-2 pl-5 text-sm text-ink/80">{warning.detail}</p>
      <p className="mt-1 pl-5 text-xs capitalize text-muted">
        {warning.category.replaceAll('_', ' ')}
      </p>
    </article>
  )
}
