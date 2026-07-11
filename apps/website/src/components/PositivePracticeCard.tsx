import type { PositivePractice } from '../types/website'

export function PositivePracticeCard({ practice }: { practice: PositivePractice }) {
  return (
    <article className="rounded-lg border border-emerald-200 bg-emerald-50 p-4">
      <h3 className="font-medium text-emerald-950">{practice.title}</h3>
      <p className="mt-1 text-sm text-emerald-900">{practice.description}</p>
    </article>
  )
}
