import type { PositivePractice } from '../types/website'

export function PositivePracticeCard({ practice }: { practice: PositivePractice }) {
  return (
    <article className="rounded-xl border border-imperial/20 bg-imperial/5 p-4">
      <h3 className="font-semibold text-imperial">{practice.title}</h3>
      <p className="mt-1 text-sm text-ink/80">{practice.description}</p>
    </article>
  )
}
