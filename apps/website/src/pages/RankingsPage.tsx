import { useMemo, useState } from 'react'
import { RankingTable } from '../components/RankingTable'
import { PageHeader } from '../components/PageHeader'
import { ErrorState, LoadingState } from '../components/StatusMessage'
import { useRankings } from '../hooks/useRankings'
import type { RankingSortKey } from '../types/rankings'

const CATEGORIES = [
  { value: 'all', label: 'All' },
  { value: 'social', label: 'Social' },
  { value: 'shopping', label: 'Shopping' },
  { value: 'ecommerce', label: 'E-Commerce' },
  { value: 'news', label: 'News' },
  { value: 'finance', label: 'Finance' },
  { value: 'productivity', label: 'Productivity' },
]

const SORT_OPTIONS: { value: RankingSortKey; label: string }[] = [
  { value: 'rank', label: 'Rank' },
  { value: 'score', label: 'Score' },
  { value: 'grade', label: 'Grade' },
  { value: 'trackerCount', label: 'Trackers' },
  { value: 'lastScannedAt', label: 'Last Scanned' },
]

const GRADE_ORDER = { A: 5, B: 4, C: 3, D: 2, F: 1 }

export function RankingsPage() {
  const [category, setCategory] = useState('all')
  const [sortBy, setSortBy] = useState<RankingSortKey>('rank')
  const [sortDesc, setSortDesc] = useState(true)
  const { data, isLoading, isError } = useRankings(category === 'all' ? undefined : category)

  const sortedEntries = useMemo(() => {
    if (!data) return []
    const entries = [...data.entries]
    entries.sort((left, right) => {
      let result = 0
      switch (sortBy) {
        case 'score':
          result = left.score - right.score
          break
        case 'grade':
          result = GRADE_ORDER[left.grade] - GRADE_ORDER[right.grade]
          break
        case 'trackerCount':
          result = left.trackerCount - right.trackerCount
          break
        case 'lastScannedAt':
          result = new Date(left.lastScannedAt).getTime() - new Date(right.lastScannedAt).getTime()
          break
        default:
          result = left.rank - right.rank
      }
      return sortDesc ? -result : result
    })
    return entries
  }, [data, sortBy, sortDesc])

  return (
    <div className="w-full px-6 py-12 sm:px-10 lg:px-14">
      <PageHeader
        title="Rankings"
        description="Sites with recent scans and enough evidence to compare."
      />

      <div className="flex flex-col gap-4 rounded-lg border border-border bg-card p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              onClick={() => setCategory(value)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                category === value
                  ? 'bg-imperial text-white'
                  : 'text-muted hover:bg-surface hover:text-imperial'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="sort-by" className="text-sm text-muted">Sort</label>
          <select
            id="sort-by"
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value as RankingSortKey)}
            className="rounded-md border border-border bg-card px-2.5 py-1.5 text-sm text-ink"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setSortDesc((value) => !value)}
            className="rounded-md border border-border px-2.5 py-1.5 text-sm text-muted transition hover:text-imperial"
          >
            {sortDesc ? '↓' : '↑'}
          </button>
        </div>
      </div>

      <div className="mt-8">
        {isLoading && <LoadingState label="Loading rankings…" />}
        {isError && <ErrorState message="Could not load rankings from the API." />}
        {data?.message && (
          <p className="mb-4 rounded-lg border border-border bg-surface/50 px-4 py-3 text-sm text-muted">
            {data.message}
            {data.excludedInsufficientEvidence > 0 && (
              <span className="mt-1 block text-muted/80">
                {data.excludedInsufficientEvidence} site(s) were excluded due to insufficient evidence or stale scans.
              </span>
            )}
          </p>
        )}
        {data && <RankingTable entries={sortedEntries} />}
      </div>
    </div>
  )
}
