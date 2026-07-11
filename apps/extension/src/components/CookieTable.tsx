import { useState } from 'react'
import type { CookieMetadata } from '../types/cookies'

const PREVIEW_LIMIT = 5

function formatCategory(category: string): string {
  return category.replace(/_/g, ' ')
}

export function CookieTable({ cookies }: { cookies: CookieMetadata[] }) {
  const [expanded, setExpanded] = useState(false)

  if (cookies.length === 0) {
    return (
      <div className="info-panel animate-fade-up">
        <p className="text-sm text-neutral-500">No cookies detected for this site.</p>
      </div>
    )
  }

  const visible = expanded ? cookies : cookies.slice(0, PREVIEW_LIMIT)
  const hiddenCount = cookies.length - PREVIEW_LIMIT

  return (
    <div
      className="info-panel animate-fade-up min-w-0 overflow-hidden"
      style={{ animationDelay: '0.2s' }}
    >
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-500">Detected</h2>
        <span className="shrink-0 text-sm tabular-nums text-neutral-500">{cookies.length}</span>
      </div>
      <ul className="flex min-w-0 flex-col">
        {visible.map((cookie, index) => (
          <li
            key={`${cookie.domain}:${cookie.name}`}
            className="animate-slide-in flex min-w-0 items-center gap-2 border-b border-steel/25 py-2 last:border-0"
            style={{ animationDelay: `${200 + index * 50}ms` }}
            title={cookie.name}
          >
            <span className="min-w-0 flex-1 truncate font-mono text-sm text-neutral-900">{cookie.name}</span>
            <span className="max-w-[5rem] shrink-0 truncate text-xs capitalize text-neutral-500">
              {formatCategory(cookie.category)}
            </span>
            <span className="w-10 shrink-0 text-right text-xs font-semibold text-neutral-600">
              {cookie.session ? 'Sess' : 'Pers'}
            </span>
          </li>
        ))}
      </ul>
      {!expanded && hiddenCount > 0 && (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="mt-2 w-full truncate text-left text-sm font-medium text-imperial hover:underline"
        >
          +{hiddenCount} more cookie{hiddenCount === 1 ? '' : 's'}
        </button>
      )}
      {expanded && cookies.length > PREVIEW_LIMIT && (
        <button
          type="button"
          onClick={() => setExpanded(false)}
          className="mt-2 w-full text-left text-sm font-medium text-imperial hover:underline"
        >
          Show less
        </button>
      )}
    </div>
  )
}
