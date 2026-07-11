import type { BehaviorPolicyFinding } from '../types/website'

export function BehaviorPolicyFindingCard({ finding }: { finding: BehaviorPolicyFinding }) {
  return (
    <article className="info-panel">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 items-start gap-3">
          <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-orange-400" />
          <h3 className="font-medium text-imperial">{finding.title}</h3>
        </div>
        <span className="shrink-0 text-xs font-semibold uppercase text-amber-700">
          {finding.confidence}
        </span>
      </div>
      <p className="mt-2 pl-5 text-sm text-ink/80">{finding.explanation}</p>
      <dl className="mt-3 grid gap-3 pl-5 text-sm sm:grid-cols-2">
        <div>
          <dt className="font-medium text-imperial">Observed Evidence</dt>
          <dd className="text-muted">{finding.observedEvidence || 'Could not verify from scan data.'}</dd>
        </div>
        <div>
          <dt className="font-medium text-imperial">Policy Evidence</dt>
          <dd className="text-muted">{finding.policyEvidence || 'Not clearly identified in the analyzed policy.'}</dd>
        </div>
      </dl>
      <p className="mt-2 pl-5 text-xs font-semibold text-amber-700">Score Impact: -{finding.scoreImpact}</p>
    </article>
  )
}
