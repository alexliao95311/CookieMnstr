import type { ScoreBreakdown as ScoreBreakdownData } from '../types/website'

export function ScoreBreakdown({ breakdown }: { breakdown: ScoreBreakdownData }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between text-sm text-neutral-500">
        <span>Starting score</span>
        <span>{breakdown.startingScore}</span>
      </div>
      <ul className="flex flex-col gap-2">
        {breakdown.deductions.map((deduction) => (
          <li key={deduction.ruleId} className="flex items-start justify-between gap-4 text-sm">
            <div>
              <p className="text-neutral-900">{deduction.explanation}</p>
              <p className="text-xs text-neutral-500">{deduction.evidence}</p>
            </div>
            <span className="whitespace-nowrap font-medium text-red-600">-{deduction.points}</span>
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-between border-t border-neutral-200 pt-3 text-base font-semibold text-neutral-900">
        <span>Final score</span>
        <span>{breakdown.finalScore}</span>
      </div>
    </div>
  )
}
