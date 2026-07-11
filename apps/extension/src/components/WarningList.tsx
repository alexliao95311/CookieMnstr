import type { ScoreDeduction } from '../types/scans'

export function WarningList({ deductions }: { deductions: ScoreDeduction[] }) {
  if (deductions.length === 0) {
    return (
      <div className="info-panel animate-fade-up">
        <p className="text-sm text-neutral-500">No warnings were generated for this scan.</p>
      </div>
    )
  }

  return (
    <div className="info-panel animate-fade-up min-w-0 overflow-hidden" style={{ animationDelay: '0.15s' }}>
      <h2 className="mb-2 text-xs font-semibold uppercase tracking-widest text-neutral-500">Score deductions</h2>
      <ul className="flex min-w-0 flex-col">
        {deductions.map((deduction, index) => (
          <li
            key={deduction.ruleId}
            className="animate-slide-in flex min-w-0 items-start justify-between gap-3 border-b border-steel/25 py-2.5 last:border-0"
            style={{ animationDelay: `${200 + index * 70}ms` }}
          >
            <div className="flex min-w-0 flex-1 items-start gap-3">
              <span
                className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                  deduction.points >= 8 ? 'bg-orange-400 animate-pulse-soft' : 'bg-steel/60'
                }`}
              />
              <div className="min-w-0">
                <p className="text-sm font-medium leading-snug text-neutral-900">{deduction.explanation}</p>
                <p className="mt-0.5 text-xs leading-snug text-neutral-500">{deduction.evidence}</p>
              </div>
            </div>
            <span className="shrink-0 text-sm font-semibold tabular-nums text-amber-700">-{deduction.points}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
