function ordinal(rank: number): string {
  const remainder = rank % 100
  if (remainder >= 11 && remainder <= 13) return `${rank}th`
  switch (rank % 10) {
    case 1: return `${rank}st`
    case 2: return `${rank}nd`
    case 3: return `${rank}rd`
    default: return `${rank}th`
  }
}

export function formatCategoryRank(rank: {
  rank: number | null
  totalInCategory: number
  categoryLabel: string
  isRankable: boolean
  message: string | null
}): string | null {
  if (rank.message) return rank.message
  if (rank.rank !== null && rank.totalInCategory > 0) {
    return `Ranked ${ordinal(rank.rank)} of ${rank.totalInCategory} ${rank.categoryLabel} sites.`
  }
  return null
}
