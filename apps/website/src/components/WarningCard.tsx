import type { Warning } from '../types/website'

export function WarningCard({ warning }: { warning: Warning }) {
  return (
    <article className="rounded-xl border border-rust/25 bg-rust/5 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold text-rust">{warning.summary}</h3>
        <span className="text-xs font-semibold uppercase tracking-wide text-rust/70">
          {warning.confidence} Confidence
        </span>
      </div>
      <p className="mt-2 text-sm text-ink/80">{warning.detail}</p>
      <p className="mt-2 text-xs font-medium capitalize text-ink/55">
        {warning.category.replaceAll('_', ' ')}
      </p>
    </article>
  )
}
