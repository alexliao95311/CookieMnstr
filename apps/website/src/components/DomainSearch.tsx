import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { searchWebsites } from '../api/client'

export function DomainSearch({ autoFocus = false }: { autoFocus?: boolean }) {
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

  return (
    <div className="w-full">
      <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row">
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
          placeholder="example.com"
          className="flex-1 rounded-md border border-neutral-300 bg-white px-4 py-2 text-sm"
        />
        <button
          type="submit"
          className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700"
        >
          View profile
        </button>
      </form>
      {suggestions.isFetching && submitted.length >= 2 && (
        <p className="mt-2 text-xs text-neutral-500">Searching indexed websites…</p>
      )}
      {suggestions.data && suggestions.data.length > 0 && (
        <ul className="mt-2 rounded-md border border-neutral-200 bg-white shadow-sm">
          {suggestions.data.slice(0, 5).map((website) => (
            <li key={website.domain}>
              <button
                type="button"
                className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-neutral-50"
                onClick={() => navigate(`/websites/${website.domain}`)}
              >
                <span>{website.displayName}</span>
                <span className="text-neutral-500">{website.domain}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
