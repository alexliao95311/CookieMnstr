import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'

export function HomePage() {
  const [query, setQuery] = useState('')
  const navigate = useNavigate()

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const domain = query.trim().replace(/^https?:\/\//, '').replace(/\/$/, '')
    if (domain) navigate(`/websites/${domain}`)
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center gap-6 px-4 py-24 text-center">
      <h1 className="text-4xl font-semibold text-neutral-900">ConsentCheck</h1>
      <p className="text-neutral-600">
        Search a website to see its evidence-backed privacy profile: detected trackers, cookie
        practices, consent-banner design, and how its behavior compares to its stated policy.
      </p>
      <form onSubmit={handleSubmit} className="flex w-full gap-2">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="example.com"
          className="flex-1 rounded-md border border-neutral-300 px-4 py-2 text-sm"
        />
        <button type="submit" className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700">
          Search
        </button>
      </form>
    </div>
  )
}
