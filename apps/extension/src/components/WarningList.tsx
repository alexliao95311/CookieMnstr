import type { ScoreDeduction } from '../types/scans'

export function WarningList({ deductions }: { deductions: ScoreDeduction[] }) {
  if (deductions.length === 0) {
    return <p className="text-sm text-neutral-500">No warnings were generated for this scan.</p>
  }

  return (
    <ul className="flex flex-col gap-2">
      {deductions.map((deduction) => (
        <li key={deduction.ruleId} className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm">
          <div className="flex items-center justify-between">
            <span className="font-medium text-amber-900">{deduction.explanation}</span>
            <span className="text-amber-700">-{deduction.points}</span>
          </div>
          <p className="mt-1 text-xs text-amber-700">{deduction.evidence}</p>
          <p className="mt-1 text-xs uppercase tracking-wide text-amber-600">
            Confidence: {deduction.confidence}
          </p>
        </li>
      ))}
    </ul>
  )
}
