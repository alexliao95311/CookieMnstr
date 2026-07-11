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
    ? 'input-field flex-1 px-3 py-2 text-sm placeholder:text-muted/70'
    : large
      ? 'input-field flex-1 px-4 py-3 text-base placeholder:text-muted/70'
      : 'input-field flex-1 px-4 py-2.5 text-sm placeholder:text-muted/70'

  const buttonClass = compact
    ? 'btn-primary shrink-0 px-3.5 py-2'
    : large
      ? 'btn-primary shrink-0 px-5 py-3'
      : 'btn-primary shrink-0 px-4 py-2.5'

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
        <ul className="info-panel mt-2 overflow-hidden !p-1">
          {suggestions.data.slice(0, 5).map((website) => (
            <li key={website.domain} className="border-b border-steel/25 last:border-0">
              <button
                type="button"
                className="flex w-full items-center justify-between px-3 py-2.5 text-left text-sm transition hover:bg-steel-light/80"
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
