import type { BehaviorPolicyFinding } from '../types/website'

export function BehaviorPolicyFindingCard({ finding }: { finding: BehaviorPolicyFinding }) {
  return (
    <article className="rounded-lg border border-orange-200 bg-orange-50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-medium text-orange-950">{finding.title}</h3>
        <span className="text-xs uppercase tracking-wide text-orange-700">{finding.confidence} confidence</span>
      </div>
      <p className="mt-2 text-sm text-orange-900">{finding.explanation}</p>
      <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
        <div>
          <dt className="font-medium text-orange-950">Observed evidence</dt>
          <dd className="text-orange-900">{finding.observedEvidence || 'Could not verify from scan data.'}</dd>
        </div>
        <div>
          <dt className="font-medium text-orange-950">Policy evidence</dt>
          <dd className="text-orange-900">{finding.policyEvidence || 'Not clearly identified in the analyzed policy.'}</dd>
        </div>
      </dl>
      <p className="mt-2 text-xs text-orange-800">Score impact: -{finding.scoreImpact}</p>
    </article>
  )
}
