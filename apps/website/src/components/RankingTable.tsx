import { Link } from 'react-router-dom'
import { GradeBadge } from './GradeBadge'
import type { RankingEntry } from '../types/rankings'

export function RankingTable({ entries }: { entries: RankingEntry[] }) {
  if (entries.length === 0) {
    return <p className="text-sm text-neutral-500">No ranked websites yet.</p>
  }

  return (
    <table className="w-full text-left text-sm">
      <thead>
        <tr className="border-b border-neutral-200 text-neutral-500">
          <th className="py-2 pr-2 font-medium">Rank</th>
          <th className="py-2 pr-2 font-medium">Website</th>
          <th className="py-2 pr-2 font-medium">Category</th>
          <th className="py-2 pr-2 font-medium">Score</th>
          <th className="py-2 font-medium">Grade</th>
        </tr>
      </thead>
      <tbody>
        {entries.map((entry) => (
          <tr key={entry.domain} className="border-b border-neutral-100">
            <td className="py-2 pr-2 text-neutral-500">{entry.rank}</td>
            <td className="py-2 pr-2">
              <Link to={`/websites/${entry.domain}`} className="font-medium text-blue-600 hover:underline">
                {entry.displayName}
              </Link>
            </td>
            <td className="py-2 pr-2 capitalize text-neutral-500">{entry.category}</td>
            <td className="py-2 pr-2">{entry.score}</td>
            <td className="py-2">
              <GradeBadge grade={entry.grade} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
