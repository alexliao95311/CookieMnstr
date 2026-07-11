import { useMemo, useState } from 'react'
import { RankingTable } from '../components/RankingTable'
import { ErrorState, LoadingState } from '../components/StatusMessage'
import { useRankings } from '../hooks/useRankings'
import type { RankingSortKey } from '../types/rankings'

const CATEGORIES = ['all', 'social', 'shopping', 'ecommerce', 'news', 'finance', 'productivity']
const SORT_OPTIONS: { value: RankingSortKey; label: string }[] = [
  { value: 'rank', label: 'Rank' },
  { value: 'score', label: 'Score' },
  { value: 'grade', label: 'Grade' },
  { value: 'trackerCount', label: 'Tracker count' },
  { value: 'lastScannedAt', label: 'Last scanned' },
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
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-semibold">Website rankings</h1>
      <p className="mt-2 max-w-3xl text-neutral-600">
        Rankings include only websites with a recent scan, a valid score, and enough evidence to compare.
        Demonstration records are labeled.
      </p>

      <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setCategory(value)}
              className={`rounded-full border px-3 py-1 text-sm capitalize ${
                category === value
                  ? 'border-neutral-900 bg-neutral-900 text-white'
                  : 'border-neutral-300 bg-white text-neutral-600 hover:bg-neutral-100'
              }`}
            >
              {value}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="sort-by" className="text-sm text-neutral-600">Sort by</label>
          <select
            id="sort-by"
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value as RankingSortKey)}
            className="rounded-md border border-neutral-300 bg-white px-3 py-1 text-sm"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setSortDesc((value) => !value)}
            className="rounded-md border border-neutral-300 bg-white px-3 py-1 text-sm"
          >
            {sortDesc ? 'Descending' : 'Ascending'}
          </button>
        </div>
      </div>

      <div className="mt-8">
        {isLoading && <LoadingState label="Loading rankings…" />}
        {isError && <ErrorState message="Could not load rankings from the API." />}
        {data?.message && (
          <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            {data.message}
            {data.excludedInsufficientEvidence > 0 && (
              <span className="mt-1 block text-amber-800">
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
