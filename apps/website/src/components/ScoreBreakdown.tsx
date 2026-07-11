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
    <div className="info-panel">
      <div className="flex items-center justify-between text-sm text-muted">
        <span>Starting Score</span>
        <span className="font-semibold tabular-nums text-imperial">{breakdown.startingScore}</span>
      </div>
      <ul className="mt-3 flex flex-col">
        {breakdown.deductions.map((deduction) => (
          <li
            key={deduction.ruleId}
            className="flex items-start justify-between gap-4 border-t border-steel/25 py-3 text-sm first:border-t-0 first:pt-0"
          >
            <div className="flex min-w-0 items-start gap-3">
              <span
                className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                  deduction.pointsDeducted >= 8 ? 'bg-orange-400' : 'bg-steel/60'
                }`}
              />
              <div className="min-w-0">
                <p className="font-medium text-imperial">{deduction.title}</p>
                <p className="text-ink/80">{deduction.description}</p>
                {formatEvidence(deduction.evidence) && (
                  <p className="mt-1 text-xs text-muted">{formatEvidence(deduction.evidence)}</p>
                )}
              </div>
            </div>
            <span className="shrink-0 font-semibold tabular-nums text-amber-700">-{deduction.pointsDeducted}</span>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex items-center justify-between border-t border-steel/25 pt-4 text-base font-semibold text-imperial">
        <span>Final Score</span>
        <span className="tabular-nums">{breakdown.finalScore}</span>
      </div>
    </div>
  )
}
