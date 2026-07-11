import type { Grade } from '../types/website'

const GRADE_COLORS: Record<Grade, string> = {
  A: 'bg-emerald-100 text-emerald-800',
  B: 'bg-lime-100 text-lime-800',
  C: 'bg-amber-100 text-amber-800',
  D: 'bg-orange-100 text-orange-800',
  F: 'bg-red-100 text-red-800',
}

export function GradeBadge({ grade }: { grade: Grade }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-bold ${GRADE_COLORS[grade]}`}>
      {grade}
    </span>
  )
}
