import { Link } from 'react-router-dom'
import { DemoBadge } from './DemoBadge'
import { GradeBadge } from './GradeBadge'
import type { WebsiteSummary } from '../types/website'

export function WebsiteCard({ website }: { website: WebsiteSummary & { rank?: number; trackerCount?: number } }) {
  return (
    <article className="rounded-lg border border-border bg-card p-4 transition hover:border-imperial/20">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-sm font-medium text-imperial">
            <Link to={`/websites/${website.domain}`} className="hover:underline">
              {website.displayName}
            </Link>
          </h3>
          <p className="truncate text-xs text-muted">{website.domain}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {website.rank !== undefined && (
            <span className="text-xs text-muted">#{website.rank}</span>
          )}
          <span className="text-base font-semibold text-imperial">{website.score}</span>
          <GradeBadge grade={website.grade} />
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
        <span className="capitalize">{website.category}</span>
        {website.trackerCount !== undefined && <span>{website.trackerCount} trackers</span>}
        <span>{new Date(website.lastScannedAt).toLocaleDateString()}</span>
        {website.isDemo && <DemoBadge />}
      </div>
    </article>
  )
}
