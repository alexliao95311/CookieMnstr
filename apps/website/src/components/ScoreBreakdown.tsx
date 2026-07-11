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
    <div className="rounded-xl border border-steel/30 bg-card p-4">
      <div className="flex items-center justify-between text-sm text-ink/60">
        <span>Starting Score</span>
        <span>{breakdown.startingScore}</span>
      </div>
      <ul className="mt-3 flex flex-col gap-3">
        {breakdown.deductions.map((deduction) => (
          <li key={deduction.ruleId} className="flex items-start justify-between gap-4 border-t border-steel/15 pt-3 text-sm">
            <div>
              <p className="font-medium text-imperial">{deduction.title}</p>
              <p className="text-ink/80">{deduction.description}</p>
              {formatEvidence(deduction.evidence) && (
                <p className="mt-1 text-xs text-ink/55">{formatEvidence(deduction.evidence)}</p>
              )}
            </div>
            <span className="whitespace-nowrap font-medium text-rust">-{deduction.pointsDeducted}</span>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex items-center justify-between border-t border-steel/30 pt-4 text-base font-semibold text-imperial">
        <span>Final Score</span>
        <span>{breakdown.finalScore}</span>
      </div>
    </div>
  )
}
