import type { ScoreBreakdown } from '../types/scans'

const GRADE_COLORS: Record<ScoreBreakdown['grade'], string> = {
  A: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  B: 'bg-lime-100 text-lime-800 border-lime-300',
  C: 'bg-amber-100 text-amber-800 border-amber-300',
  D: 'bg-orange-100 text-orange-800 border-orange-300',
  F: 'bg-red-100 text-red-800 border-red-300',
}

export function ScoreCard({ score, domain }: { score: ScoreBreakdown; domain: string }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-card p-4 shadow-sm">
      <div>
        <p className="text-xs uppercase tracking-wide text-neutral-500">Privacy score for</p>
        <p className="font-medium text-imperial">{domain}</p>
      </div>
      <div className="flex items-center gap-3">
        <span className="text-2xl font-semibold text-imperial">{score.finalScore}</span>
        <span
          className={`rounded-full border px-3 py-1 text-sm font-semibold ${GRADE_COLORS[score.grade]}`}
        >
          {score.grade}
        </span>
      </div>
    </div>
  )
}
