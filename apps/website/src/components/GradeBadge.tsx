import type { Grade } from '../types/website'

const GRADE_COLORS: Record<Grade, string> = {
  A: 'bg-green-100 text-green-800 border-green-500 dark:bg-green-950/50 dark:text-green-300 dark:border-green-600',
  B: 'bg-green-50 text-green-700 border-green-400 dark:bg-green-950/40 dark:text-green-400 dark:border-green-700',
  C: 'bg-yellow-100 text-yellow-900 border-yellow-400 dark:bg-yellow-950/40 dark:text-yellow-300 dark:border-yellow-600',
  D: 'bg-orange-100 text-orange-800 border-orange-400 dark:bg-orange-950/40 dark:text-orange-300 dark:border-orange-600',
  F: 'bg-red-200 text-red-800 border-red-500 dark:bg-red-950/50 dark:text-red-300 dark:border-red-500',
}

export function GradeBadge({ grade }: { grade: Grade }) {
  return (
    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-bold ${GRADE_COLORS[grade]}`}>
      {grade}
    </span>
  )
}
