import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { searchWebsites } from '../api/client'

export function DomainSearch({
  autoFocus = false,
  compact = false,
  large = false,
}: {
  autoFocus?: boolean
  compact?: boolean
  large?: boolean
}) {
  const [query, setQuery] = useState('')
  const [submitted, setSubmitted] = useState('')
  const navigate = useNavigate()

  const suggestions = useQuery({
    queryKey: ['website-search', submitted],
    queryFn: () => searchWebsites(submitted),
    enabled: submitted.length >= 2,
  })

  function normalizeDomain(value: string) {
    return value.trim().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/$/, '')
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const domain = normalizeDomain(query)
    if (domain) navigate(`/websites/${domain}`)
  }

  const inputClass = compact
    ? 'flex-1 rounded-lg border border-border bg-card px-3 py-2 text-sm text-ink placeholder:text-muted/70 focus:border-imperial/40 focus:ring-1 focus:ring-imperial/10'
    : large
      ? 'flex-1 rounded-xl border border-border bg-card px-4 py-3 text-base text-ink placeholder:text-muted/70 focus:border-imperial/40 focus:ring-2 focus:ring-imperial/10'
      : 'flex-1 rounded-lg border border-border bg-card px-4 py-2.5 text-sm text-ink placeholder:text-muted/70 focus:border-imperial/40'

  const buttonClass = compact
    ? 'shrink-0 rounded-lg bg-imperial px-3.5 py-2 text-sm font-medium text-white transition hover:bg-imperial-light'
    : large
      ? 'shrink-0 rounded-xl bg-imperial px-5 py-3 text-sm font-medium text-white transition hover:bg-imperial-light'
      : 'shrink-0 rounded-lg bg-imperial px-4 py-2.5 text-sm font-medium text-white transition hover:bg-imperial-light'

  return (
    <div className="w-full">
      <form onSubmit={handleSubmit} className="flex gap-2">
        <label htmlFor="domain-search" className="sr-only">
          Search by domain
        </label>
        <input
          id="domain-search"
          value={query}
          autoFocus={autoFocus}
          onChange={(event) => {
            setQuery(event.target.value)
            setSubmitted(normalizeDomain(event.target.value))
          }}
          placeholder="Search any website, e.g. youtube.com"
          className={inputClass}
        />
        <button type="submit" className={buttonClass}>
          Scan
        </button>
      </form>
      {!compact && suggestions.isFetching && submitted.length >= 2 && (
        <p className="mt-2 text-xs text-muted">Searching previously scanned websites…</p>
      )}
      {!compact && suggestions.data && suggestions.data.length > 0 && (
        <ul className="mt-2 overflow-hidden rounded-xl border border-border bg-card">
          {suggestions.data.slice(0, 5).map((website) => (
            <li key={website.domain} className="border-b border-border/60 last:border-0">
              <button
                type="button"
                className="flex w-full items-center justify-between px-4 py-2.5 text-left text-sm transition hover:bg-surface"
                onClick={() => navigate(`/websites/${website.domain}`)}
              >
                <span className="font-medium text-imperial">{website.displayName}</span>
                <span className="text-muted">{website.domain}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
