import type { Warning } from '../types/website'

export function WarningCard({ warning }: { warning: Warning }) {
  return (
    <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
      <div className="flex items-center justify-between">
        <p className="font-medium text-amber-900">{warning.summary}</p>
        <span className="text-xs uppercase tracking-wide text-amber-600">{warning.confidence} confidence</span>
      </div>
      <p className="mt-2 text-sm text-amber-800">{warning.detail}</p>
    </div>
  )
}
