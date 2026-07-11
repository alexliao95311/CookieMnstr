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
    <div className="overflow-x-auto rounded-lg border border-border bg-card">
      <table className="min-w-full text-left text-sm">
        <thead className="border-b border-border bg-surface/50 text-muted">
          <tr>
            <th className="px-4 py-3 font-medium">Rank</th>
            <th className="px-4 py-3 font-medium">Website</th>
            <th className="px-4 py-3 font-medium">Category</th>
            <th className="px-4 py-3 font-medium">Score</th>
            <th className="px-4 py-3 font-medium">Grade</th>
            <th className="px-4 py-3 font-medium">Trackers</th>
            <th className="px-4 py-3 font-medium">Last Scanned</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => (
            <tr key={entry.domain} className="border-t border-border/60 transition hover:bg-surface/30">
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
              <td className="px-4 py-3 font-semibold text-imperial">{entry.score}</td>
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
