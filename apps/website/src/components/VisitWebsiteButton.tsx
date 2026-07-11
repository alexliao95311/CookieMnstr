import { websiteUrl } from '../lib/websiteUrl'

export function VisitWebsiteButton({
  domain,
  compact = false,
}: {
  domain: string
  compact?: boolean
}) {
  const href = websiteUrl(domain)

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer noopener"
      className={
        compact
          ? 'inline-flex shrink-0 items-center rounded-md border border-imperial/25 px-2.5 py-1 text-xs font-medium text-imperial transition hover:border-imperial/50 hover:bg-surface'
          : 'inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-imperial/25 px-4 py-2 text-sm font-medium text-imperial transition hover:border-imperial/50 hover:bg-surface'
      }
    >
      Visit Website
      <ExternalIcon />
    </a>
  )
}

function ExternalIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      <polyline points="15 3 21 3 21 9" />
      <line x1="10" y1="14" x2="21" y2="3" />
    </svg>
  )
}
