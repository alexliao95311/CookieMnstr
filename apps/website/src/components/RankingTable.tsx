import { Link } from 'react-router-dom'
import { DemoBadge } from './DemoBadge'
import { GradeBadge } from './GradeBadge'
import type { RankingEntry } from '../types/rankings'

export function RankingTable({ entries }: { entries: RankingEntry[] }) {
  if (entries.length === 0) {
    return <p className="text-sm text-neutral-500">No ranked websites yet. Submit scans through the extension to populate rankings.</p>
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white">
      <table className="min-w-full text-left text-sm">
        <thead className="bg-neutral-50 text-neutral-500">
          <tr>
            <th className="px-4 py-3 font-medium">Rank</th>
            <th className="px-4 py-3 font-medium">Website</th>
            <th className="px-4 py-3 font-medium">Category</th>
            <th className="px-4 py-3 font-medium">Score</th>
            <th className="px-4 py-3 font-medium">Grade</th>
            <th className="px-4 py-3 font-medium">Trackers</th>
            <th className="px-4 py-3 font-medium">Last scanned</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => (
            <tr key={entry.domain} className="border-t border-neutral-100">
              <td className="px-4 py-3 text-neutral-500">
                {entry.rank}
                {entry.tiedCount > 1 ? ` (tied ×${entry.tiedCount})` : ''}
              </td>
              <td className="px-4 py-3">
                <div className="flex flex-col gap-1">
                  <Link to={`/websites/${entry.domain}`} className="font-medium text-blue-700 hover:underline">
                    {entry.displayName}
                  </Link>
                  <span className="text-xs text-neutral-500">{entry.domain}</span>
                  {entry.isDemo && <DemoBadge />}
                </div>
              </td>
              <td className="px-4 py-3 capitalize text-neutral-600">{entry.category}</td>
              <td className="px-4 py-3 font-medium">{entry.score}</td>
              <td className="px-4 py-3">
                <GradeBadge grade={entry.grade} />
              </td>
              <td className="px-4 py-3">{entry.trackerCount}</td>
              <td className="px-4 py-3 text-neutral-600">{new Date(entry.lastScannedAt).toLocaleDateString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
