import type { ScoreBreakdown as ScoreBreakdownData } from '../types/website'

function formatEvidence(evidence: ScoreBreakdownData['deductions'][number]['evidence']) {
  if (typeof evidence === 'string') return evidence
  if (evidence.summary) return evidence.summary
  if (evidence.observed || evidence.policy) {
    return [evidence.observed, evidence.policy].filter(Boolean).join(' ')
  }
  return ''
}

export function ScoreBreakdown({ breakdown }: { breakdown: ScoreBreakdownData }) {
  return (
    <div className="rounded-xl border border-neutral-200 bg-white p-4">
      <div className="flex items-center justify-between text-sm text-neutral-500">
        <span>Starting score</span>
        <span>{breakdown.startingScore}</span>
      </div>
      <ul className="mt-3 flex flex-col gap-3">
        {breakdown.deductions.map((deduction) => (
          <li key={deduction.ruleId} className="flex items-start justify-between gap-4 border-t border-neutral-100 pt-3 text-sm">
            <div>
              <p className="font-medium text-neutral-900">{deduction.title}</p>
              <p className="text-neutral-700">{deduction.description}</p>
              {formatEvidence(deduction.evidence) && (
                <p className="mt-1 text-xs text-neutral-500">{formatEvidence(deduction.evidence)}</p>
              )}
            </div>
            <span className="whitespace-nowrap font-medium text-red-600">-{deduction.pointsDeducted}</span>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex items-center justify-between border-t border-neutral-200 pt-4 text-base font-semibold">
        <span>Final score</span>
        <span>{breakdown.finalScore}</span>
      </div>
    </div>
  )
}
