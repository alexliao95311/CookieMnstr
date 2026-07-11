import { useState } from 'react'
import { RankingTable } from '../components/RankingTable'
import { useRankings } from '../hooks/useRankings'

const CATEGORIES = ['all', 'social', 'ecommerce', 'news', 'finance', 'productivity']

export function RankingsPage() {
  const [category, setCategory] = useState('all')
  const { data, isLoading, isError } = useRankings(category === 'all' ? undefined : category)

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <h1 className="mb-6 text-2xl font-semibold text-neutral-900">Rankings</h1>

      <div className="mb-6 flex gap-2">
        {CATEGORIES.map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setCategory(value)}
            className={`rounded-full border px-3 py-1 text-sm capitalize ${
              category === value
                ? 'border-neutral-900 bg-neutral-900 text-white'
                : 'border-neutral-300 text-neutral-600 hover:bg-neutral-100'
            }`}
          >
            {value}
          </button>
        ))}
      </div>

      {isLoading && <p className="text-sm text-neutral-500">Loading rankings…</p>}
      {isError && <p className="text-sm text-red-600">Could not load rankings.</p>}
      {data && <RankingTable entries={data.entries} />}
    </div>
  )
}
