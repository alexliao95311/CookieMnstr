import { Link } from 'react-router-dom'
import { DemoBadge } from './DemoBadge'
import { GradeBadge } from './GradeBadge'
import type { RankingEntry } from '../types/rankings'

export function RankingTable({ entries }: { entries: RankingEntry[] }) {
  if (entries.length === 0) {
    return (
      <p className="text-sm text-muted">
        No ranked websites yet. Scan a site or contribute through the extension to populate rankings.
      </p>
    )
  }

  return (
    <div className="info-panel overflow-x-auto !p-0">
      <table className="min-w-full text-left text-sm">
        <thead className="border-b border-steel/25 text-xs font-semibold uppercase tracking-widest text-muted">
          <tr>
            <th className="px-4 py-3 font-semibold">Rank</th>
            <th className="px-4 py-3 font-semibold">Website</th>
            <th className="px-4 py-3 font-semibold">Category</th>
            <th className="px-4 py-3 font-semibold">Score</th>
            <th className="px-4 py-3 font-semibold">Grade</th>
            <th className="px-4 py-3 font-semibold">Trackers</th>
            <th className="px-4 py-3 font-semibold">Last Scanned</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => (
            <tr key={entry.domain} className="border-t border-steel/25 transition hover:bg-steel-light/60">
              <td className="px-4 py-3 text-muted">
                {entry.rank}
                {entry.tiedCount > 1 ? ` (Tied ×${entry.tiedCount})` : ''}
              </td>
              <td className="px-4 py-3">
                <div className="flex flex-col gap-0.5">
                  <Link to={`/websites/${entry.domain}`} className="font-medium text-imperial hover:underline">
                    {entry.displayName}
                  </Link>
                  <span className="text-xs text-muted">{entry.domain}</span>
                  {entry.isDemo && <DemoBadge />}
                </div>
              </td>
              <td className="px-4 py-3 capitalize text-muted">{entry.category}</td>
              <td className="px-4 py-3 font-semibold tabular-nums text-imperial">{entry.score}</td>
              <td className="px-4 py-3">
                <GradeBadge grade={entry.grade} />
              </td>
              <td className="px-4 py-3 text-muted">{entry.trackerCount}</td>
              <td className="px-4 py-3 text-muted">{new Date(entry.lastScannedAt).toLocaleDateString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
