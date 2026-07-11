import type { Grade } from '../types/website'

const GRADE_COLORS: Record<Grade, string> = {
  A: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  B: 'bg-lime-100 text-lime-800 border-lime-300',
  C: 'bg-amber-100 text-amber-800 border-amber-300',
  D: 'bg-orange-100 text-orange-800 border-orange-300',
  F: 'bg-red-100 text-red-800 border-red-300',
}

export function GradeBadge({ grade }: { grade: Grade }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-sm font-semibold ${GRADE_COLORS[grade]}`}>
      {grade}
    </span>
  )
}
