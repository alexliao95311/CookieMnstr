import type { PositivePractice } from '../types/website'

export function PositivePracticeCard({ practice }: { practice: PositivePractice }) {
  return (
    <article className="info-panel">
      <div className="flex items-start gap-3">
        <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-golden" />
        <div>
          <h3 className="font-medium text-imperial">{practice.title}</h3>
          <p className="mt-1 text-sm text-ink/80">{practice.description}</p>
        </div>
      </div>
    </article>
  )
}
