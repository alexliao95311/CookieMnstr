import { useEffect, useState } from 'react'
import { explainCookie } from '../lib/api'
import { getCachedCookiePurpose, saveCachedCookiePurpose } from '../lib/storage'
import type { CookieCategory, CookieMetadata } from '../types/cookies'

function CookiePurposeCell({
  name,
  domain,
  category,
  fallbackPurpose,
}: {
  name: string
  domain: string
  category: CookieCategory
  fallbackPurpose: string
}) {
  const [purpose, setPurpose] = useState(fallbackPurpose)
  const [loading, setLoading] = useState(category === 'unknown')

  useEffect(() => {
    if (category !== 'unknown') return
    let cancelled = false

    async function resolvePurpose() {
      const cached = await getCachedCookiePurpose(name)
      if (cancelled) return
      if (cached) {
        setPurpose(cached)
        setLoading(false)
        return
      }
      try {
        const aiPurpose = await explainCookie(name, domain)
        if (cancelled) return
        setPurpose(aiPurpose)
        saveCachedCookiePurpose(name, aiPurpose).catch(() => {})
      } catch {
        // Keep the generic fallback purpose text if the AI call fails.
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    resolvePurpose()
    return () => {
      cancelled = true
    }
  }, [name, domain, category])

  if (loading) {
    return (
      <span
        className="inline-block h-3 w-28 max-w-full animate-pulse rounded bg-neutral-200"
        role="status"
        aria-label="Generating cookie purpose…"
      />
    )
  }

  return <>{purpose}</>
}

export function CookieTable({ cookies }: { cookies: CookieMetadata[] }) {
  if (cookies.length === 0) {
    return <p className="text-sm text-neutral-500">No cookies detected for this site.</p>
  }

  return (
    <table className="w-full text-left text-sm">
      <thead>
        <tr className="border-b border-neutral-200 text-neutral-500">
          <th className="py-2 pr-2 font-medium">Name</th>
          <th className="py-2 pr-2 font-medium">Purpose</th>
          <th className="py-2 pr-2 font-medium">Category</th>
          <th className="py-2 pr-2 font-medium">Host-only</th>
          <th className="py-2 pr-2 font-medium">Secure</th>
          <th className="py-2 pr-2 font-medium">HttpOnly</th>
          <th className="py-2 font-medium">Persistent</th>
        </tr>
      </thead>
      <tbody>
        {cookies.map((cookie) => (
          <tr key={`${cookie.domain}:${cookie.name}`} className="border-b border-neutral-100">
            <td className="py-2 pr-2 font-mono text-xs">{cookie.name}</td>
            <td className="py-2 pr-2 max-w-[24rem] text-sm text-neutral-600 break-words">
              <CookiePurposeCell
                name={cookie.name}
                domain={cookie.domain}
                category={cookie.category}
                fallbackPurpose={cookie.purpose}
              />
            </td>
            <td className="py-2 pr-2 capitalize text-neutral-700">{cookie.category}</td>
            <td className="py-2 pr-2">{cookie.hostOnly ? 'Yes' : 'No'}</td>
            <td className="py-2 pr-2">{cookie.secure ? 'Yes' : 'No'}</td>
            <td className="py-2 pr-2">{cookie.httpOnly ? 'Yes' : 'No'}</td>
            <td className="py-2">{cookie.session ? 'Session' : 'Persistent'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
