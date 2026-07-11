import type { BehaviorPolicyFinding } from '../types/website'

export function BehaviorPolicyFindingCard({ finding }: { finding: BehaviorPolicyFinding }) {
  return (
    <article className="rounded-xl border border-rust/25 bg-rust/5 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold text-rust">{finding.title}</h3>
        <span className="text-xs font-semibold uppercase tracking-wide text-rust/70">
          {finding.confidence} Confidence
        </span>
      </div>
      <p className="mt-2 text-sm text-ink/80">{finding.explanation}</p>
      <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
        <div>
          <dt className="font-medium text-imperial">Observed Evidence</dt>
          <dd className="text-ink/80">{finding.observedEvidence || 'Could not verify from scan data.'}</dd>
        </div>
        <div>
          <dt className="font-medium text-imperial">Policy Evidence</dt>
          <dd className="text-ink/80">{finding.policyEvidence || 'Not clearly identified in the analyzed policy.'}</dd>
        </div>
      </dl>
      <p className="mt-2 text-xs font-medium text-rust">Score Impact: -{finding.scoreImpact}</p>
    </article>
  )
}
