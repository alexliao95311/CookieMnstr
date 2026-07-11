import { Link } from 'react-router-dom'
import { DemoBadge } from './DemoBadge'
import { GradeBadge } from './GradeBadge'
import type { WebsiteSummary } from '../types/website'

export function WebsiteCard({ website }: { website: WebsiteSummary & { rank?: number; trackerCount?: number } }) {
  return (
    <article className="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div>
          <h3 className="font-medium text-neutral-900">
            <Link to={`/websites/${website.domain}`} className="hover:underline">
              {website.displayName}
            </Link>
          </h3>
          <p className="text-sm text-neutral-500">{website.domain}</p>
        </div>
        <div className="flex items-center gap-2">
          {website.rank !== undefined && <span className="text-sm text-neutral-500">#{website.rank}</span>}
          <span className="text-lg font-semibold">{website.score}</span>
          <GradeBadge grade={website.grade} />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
        <span className="capitalize">{website.category}</span>
        {website.trackerCount !== undefined && <span>{website.trackerCount} trackers</span>}
        <span>Scanned {new Date(website.lastScannedAt).toLocaleDateString()}</span>
        {website.isDemo && <DemoBadge />}
      </div>
    </article>
  )
}
